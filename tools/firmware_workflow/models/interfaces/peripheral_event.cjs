// Shared event envelope used at the boundary between an MCU backend and models.
const SCHEMA_VERSION = 1;

function createPeripheralEvent({ timeUs, source, actor, kind, interfaceName, operation, bus, endpoint, data }) {
  if (!Number.isSafeInteger(timeUs) || timeUs < 0) throw Error('Peripheral event timeUs must be a non-negative safe integer');
  if (!['pin', 'bus'].includes(kind)) throw Error(`Unsupported peripheral event kind ${kind}`);
  if (typeof interfaceName !== 'string' || typeof operation !== 'string') throw Error('Peripheral event interface and operation are required');
  const event = {
    schema_version: SCHEMA_VERSION,
    time_us: timeUs,
    source,
    kind,
    interface: interfaceName,
    operation,
    endpoint: endpoint || {},
    data: data || {},
  };
  if (actor) event.actor = actor;
  if (bus) event.bus = bus;
  return event;
}

function validatePeripheralEvent(event) {
  return !!event && event.schema_version === SCHEMA_VERSION && Number.isSafeInteger(event.time_us) &&
    event.time_us >= 0 && typeof event.source === 'string' && ['pin', 'bus'].includes(event.kind) &&
    typeof event.interface === 'string' && typeof event.operation === 'string' &&
    event.endpoint && typeof event.endpoint === 'object' && event.data && typeof event.data === 'object';
}

module.exports = { SCHEMA_VERSION, createPeripheralEvent, validatePeripheralEvent };
