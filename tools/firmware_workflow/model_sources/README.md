# Peripheral model provenance

Record one `README.md` or JSON note per model implementation with:

- Exact manufacturer part number and supported behavior subset.
- Source URL and commit/version for reused code, its license, and required notices.
- Datasheet title/revision and sections used when writing an original model.
- MCU backend and interfaces used to connect the model.
- Validation evidence: protocol vectors, datasheet timing/values, reference-driver behavior, and known limits.

Downloaded code is reviewed before it enters `models/`. Preserve its license and attribution. Adapt it behind the local model interface rather than adding component behavior to a backend runner. For an original model, record it as datasheet-derived and distinguish verified behavior from assumptions. An unverified model must be labeled experimental and cannot support a passing correctness claim.
