// Translate local GPIO/UART events to unchanged EmbedGym timing models.
const request = require('../client.cjs');

module.exports = function createEmbedGymStreamModel(config, context) {
  const isGps = config.type === 'embedgym_pa1616s';
  let latestRx = [];

  function scheduleResult(result) {
    for (const drive of result.drives || []) {
      const atNs = drive.at_ns;
      const high = config.type === 'embedgym_ds18b20' ? !drive.level : drive.level;
      context.scheduleAt(atNs, () => context.drivePhysicalSignal(
        config.type === 'embedgym_hcsr04' ? config.echo_signal : config.signal, high));
    }
    latestRx.push(...(result.rx_bytes || []));
    if (result.next_deadline_ns !== null && result.next_deadline_ns !== undefined) {
      const deadline = result.next_deadline_ns;
      context.scheduleAt(deadline, () => {
        const ticked = request({ name: config.name, type: config.type, operation: 'tick', now_ns: deadline,
          parameters: config.parameters || {}, listening: context.uartReceiveEnabled() });
        scheduleResult(ticked);
        if (ticked.rx_bytes?.length) context.injectUart(Buffer.from(ticked.rx_bytes));
      });
    }
  }

  function invoke(operation, values = {}) {
    const result = request({ name: config.name, type: config.type, operation, now_ns: values.now_ns ?? 0,
      parameters: config.parameters || {}, ...values });
    scheduleResult(result);
    if (result.rx_bytes?.length) context.injectUart(Buffer.from(result.rx_bytes));
    return result;
  }

  if (isGps) invoke('start', { now_ns: 0 });
  return {
    type: config.type,
    component: config.component,
    bus: isGps ? 'uart' : undefined,
    busName: isGps ? config.bus : undefined,
    note: `Original EmbedGym ${config.type} source via timed Python bridge; the local adapter maps model events to the AVR backend.`,
    handleEvent(event) {
      if (isGps) {
        if (event.interface !== 'uart' || event.operation !== 'tx_byte' || event.bus !== config.bus) return {};
        invoke('tx_byte', { now_ns: event.time_us * 1000, byte: event.data.byte,
          framing: { baud: event.data.baud, data_bits: 8, parity: 'none', stop_bits: 1 },
          listening: context.uartReceiveEnabled() });
        return {};
      }
      if (event.kind !== 'pin') return {};
      if (config.type === 'embedgym_hcsr04') {
        if (event.endpoint.signal !== config.trigger_signal) return {};
        invoke('trigger', { now_ns: event.time_us * 1000, high: !!event.data.physical_high });
      } else if (event.endpoint.signal === config.signal) {
        invoke('line', { now_ns: event.time_us * 1000, high: !!event.data.physical_high });
      }
      return {};
    },
    read(property) {
      if (property === 'echo' && config.type === 'embedgym_hcsr04') return context.signalState(config.echo_signal).physical_high;
      if (property === 'rx_bytes' && isGps) return latestRx.slice();
      throw Error(`Unknown observation ${config.name}.${property}`);
    },
  };
};
