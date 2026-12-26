# `config/`

App constants and typed access to environment variables. Read env here (parsed
and validated once) rather than reaching for `process.env` across the codebase.
