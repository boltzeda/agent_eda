# ULN2803A model provenance

- Part: ULN2803A eight-channel Darlington sink driver.
- Implementation: local digital abstraction in `models/drivers/uln2803a/model.cjs`.
- Source basis: a handwritten logic abstraction of the ULN2803A's low-side sink function. Consult the exact manufacturer datasheet revision for electrical design; the abstraction does not encode its electrical limits.
- Validation status: logic-level workflow example only; not independently compared against datasheet timing or values, and no electrical, thermal, current, clamp-diode, or transient validation is implemented.
- Integration: configured channel-to-MCU-signal map in the board manifest; load models observe the driver's channel state.
- External model source: none reused or downloaded.
