from django.db.models.fields.files import FieldFile

from apps.core.utils import client_ip, hash_ip

from .models import AuditLog


def _jsonable(v):
    if v is None or isinstance(v, (str, int, float, bool)):
        return v
    if isinstance(v, FieldFile):  # fichiers
        return v.name or ""
    if isinstance(v, (dict, list)):
        return v
    return str(v)


def diff(before: dict, after: dict) -> dict:
    out = {}
    for k in set(before) | set(after):
        a, b = before.get(k), after.get(k)
        if a != b:
            out[k] = {"avant": _jsonable(a), "après": _jsonable(b)}
    return out


def snapshot(obj, exclude=("updated_at", "created_at")):
    data = {}
    for f in obj._meta.concrete_fields:
        if f.name in exclude:
            continue
        val = getattr(obj, f.attname)
        if isinstance(val, str) and len(val) > 500:
            val = val[:500] + "…"
        data[f.name] = _jsonable(val)
    return data


def log(request, action, obj=None, changes=None, username=None):
    user = getattr(request, "user", None) if request else None
    user = user if user is not None and user.is_authenticated else None
    AuditLog.objects.create(
        user=user,
        username=username or (user.get_username() if user else ""),
        action=action,
        model=obj._meta.verbose_name if obj is not None else "",
        object_id=str(obj.pk) if obj is not None and obj.pk else "",
        object_repr=str(obj)[:255] if obj is not None else "",
        changes=changes or {},
        ip_hash=hash_ip(client_ip(request)) if request else "",
    )
