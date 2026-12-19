"""Copy documents already on disk into the configured storage (Zata)."""
from pathlib import Path

from django.conf import settings
from django.core.exceptions import SuspiciousFileOperation
from django.core.files import File
from django.core.files.storage import FileSystemStorage, storages
from django.core.management.base import BaseCommand, CommandError

from apps.delivery.models import Contract, Proposal
from apps.partners.models import Partner
from apps.reports.models import Report

# Every FileField and ImageField in the project, as (model, field name)
# pairs. A new upload field belongs here too, or the cutover leaves it
# behind on disk.
UPLOAD_FIELDS = (
    (Proposal, "document"),
    (Contract, "unsigned_document"),
    (Contract, "signed_document"),
    (Report, "document"),
    (Partner, "logo"),
)


class Command(BaseCommand):
    help = (
        "Copy documents from the local media directory into the configured "
        "storage backend. Run this once after switching uploads to Zata."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report what would be copied without writing anything.",
        )
        parser.add_argument(
            "--media-root",
            default=str(settings.MEDIA_ROOT),
            help="Where the existing files live. Defaults to MEDIA_ROOT.",
        )

    def handle(self, *args, **options):
        target = storages["default"]
        if isinstance(target, FileSystemStorage):
            raise CommandError(
                "The default storage is still the local filesystem. Set "
                "ZATA_BUCKET and the Zata credentials before running this."
            )

        source = FileSystemStorage(location=options["media_root"])
        dry_run = options["dry_run"]
        copied = skipped = missing = 0

        for model, field in UPLOAD_FIELDS:
            rows = model.objects.exclude(**{field: ""}).exclude(**{f"{field}__isnull": True})
            for row in rows.iterator():
                name = getattr(row, field).name
                if not name:
                    continue

                # Already in the target: a second run must not duplicate it.
                try:
                    if target.exists(name):
                        skipped += 1
                        continue
                except SuspiciousFileOperation:
                    self.stderr.write(f"  ! refused suspicious key: {name}")
                    missing += 1
                    continue

                local = Path(options["media_root"]) / name
                if not local.is_file():
                    self.stderr.write(f"  ! not on disk: {model.__name__} {row.pk} {name}")
                    missing += 1
                    continue

                if dry_run:
                    self.stdout.write(f"  would copy {name} ({local.stat().st_size} bytes)")
                    copied += 1
                    continue

                with source.open(name) as handle:
                    # save() returns the name actually used; file_overwrite is
                    # off, so a clash would rename and leave the database
                    # pointing at nothing. Fail loudly instead.
                    written = target.save(name, File(handle))
                if written != name:
                    target.delete(written)
                    raise CommandError(
                        f"{name} could not be written under its own key "
                        f"(storage chose {written}). Resolve the clash by hand."
                    )
                self.stdout.write(f"  copied {name}")
                copied += 1

        verb = "would copy" if dry_run else "copied"
        self.stdout.write(
            self.style.SUCCESS(
                f"{verb} {copied}, already present {skipped}, missing {missing}"
            )
        )
        if not dry_run and copied:
            self.stdout.write(
                "Verify a download in the console, then take the local files "
                "out of nginx's reach before deleting them."
            )
