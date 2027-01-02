---
kind: fix
---
The audit no longer finds a host name in a property read of a field named local, lan or internal inside the scripts of a release disk image or archive, and no longer finds the placeholder user `sample` as a home folder. A quoted private host, a host in an XML value and a real home folder are still found.
