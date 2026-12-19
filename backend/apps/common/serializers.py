from rest_framework import serializers


class UUIDRelatedField(serializers.SlugRelatedField):
    """A foreign key addressed by the target's ``uuid`` rather than its pk.

    Every model in the project carries a uuid (see ``TimeStampedModel``), and
    the API exposes only that. Writing relations the same way keeps sequential
    primary keys out of request and response bodies — a client cannot infer how
    many organisations ORA has from a proposal payload — and gives the React
    admin one identifier per record instead of two.
    """

    def __init__(self, **kwargs):
        kwargs.setdefault("slug_field", "uuid")
        super().__init__(**kwargs)
