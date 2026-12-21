# Project constraints

- Treat the OpenEDA Challenge values in `README.md` as benchmark requirements,
  not as evidence that a circuit is safe or ready to manufacture.
- Keep sourced facts, engineering assumptions, and unresolved decisions distinct.
- Cite manufacturer datasheets for selected parts, pin mappings, limits, and
  footprints. Do not infer a physical pin map from a symbol name.
- Do not add a schematic or PCB until the exact parts, power topology, and
  connectivity have been reviewed against authoritative sources.
- The challenge specifies a 3.7 V, 5,000 mAh battery, but does not identify its
  chemistry or protection. Any future charger or battery-protection design must
  be reviewed for cell chemistry, charge limits, temperature, fault protection,
  and thermal dissipation.
- Keep every power-budget input traceable to a datasheet, measurement, or cited
  site-specific resource. Unknown values stay `null` in the example input and
  must be supplied before calculating a project budget.
- A calculated energy balance is not a substitute for transient, thermal,
  battery-life, environmental, safety, or manufacturing validation.
