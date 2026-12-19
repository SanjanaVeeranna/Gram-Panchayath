# Use the operating system's certificate store for HTTPS. Needed behind corporate
# TLS-inspecting proxies (e.g. Zscaler), whose root CA is trusted by Windows but
# not by Python's bundled certifi list. Must run before any HTTP client is created.
try:
    import truststore

    truststore.inject_into_ssl()
except ImportError:
    pass
