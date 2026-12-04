const { createPeripheralEvent } = require('../../../models/interfaces/peripheral_event.cjs');

function attachUsartAdapter(cpu, usart, clockHz, uart, nowMs, nowUs, recordEvent, busName, models) {
  const pendingRx = [];
  function event(operation, data) {
    const event = createPeripheralEvent({ timeUs: nowUs(), source: 'atmega328p-avr8js', kind: 'bus',
      interfaceName: 'uart', operation, bus: busName, endpoint: {}, data });
    if (operation === 'tx_byte') models?.dispatchPeripheralEvent(event);
    recordEvent(event);
  }
  usart.onConfigurationChange = () => { uart.baud = usart.baudRate; };
  usart.onByteTransmit = byte => {
    uart.text += String.fromCharCode(byte);
    uart.bytes.push(byte);
    uart.tx.push({ time_ms: nowMs(), byte, char: String.fromCharCode(byte) });
    uart.baud = usart.baudRate;
    event('tx_byte', { byte, baud: usart.baudRate });
  };
  usart.onRxComplete = () => {
    const byte = pendingRx.shift();
    if (byte !== undefined) {
      uart.rx_received.push(byte);
      event('rx_complete', { byte, baud: usart.baudRate });
    }
  };
  return {
    inject(value) {
      const bytes = Buffer.isBuffer(value) ? [...value] : [...String(value)].map(ch => ch.charCodeAt(0) & 0xff);
      // avr8js rejects overlapping RX frames. Space bytes by one complete frame.
      const frameCycles = Math.ceil(clockHz / (usart.baudRate || 9600) * 10);
      bytes.forEach((byte, i) => cpu.addClockEvent(() => {
        if (!usart.rxEnable) {
          uart.rx_dropped.push({ byte, reason: 'USART RX disabled' });
          event('rx_byte', { byte, accepted: false, reason: 'USART RX disabled' });
        } else if (usart.writeByte(byte) === false) {
          uart.rx_dropped.push({ byte, reason: 'USART RX busy' });
          event('rx_byte', { byte, accepted: false, reason: 'USART RX busy' });
        } else {
          pendingRx.push(byte);
          event('rx_byte', { byte, accepted: true, baud: usart.baudRate });
        }
      }, i * frameCycles));
      uart.rx_injected.push(...bytes);
      uart.rx_events.push({ time_ms: nowMs(), bytes });
    },
  };
}
module.exports = { attachUsartAdapter };
