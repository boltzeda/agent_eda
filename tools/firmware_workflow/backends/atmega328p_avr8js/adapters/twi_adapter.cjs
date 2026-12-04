const { createPeripheralEvent } = require('../../../models/interfaces/peripheral_event.cjs');

function attachTwiAdapter(avr, cpu, clockHz, models, recordEvent, nowUs, busName) {
  const twi = new avr.AVRTWI(cpu, avr.twiConfig, clockHz);
  function transact(operation, data = {}) {
    const event = createPeripheralEvent({ timeUs: nowUs(), source: 'atmega328p-avr8js', kind: 'bus',
      interfaceName: 'i2c', operation, bus: busName, endpoint: {}, data });
    const response = models.dispatchPeripheralEvent(event);
    Object.assign(event.data, response);
    recordEvent(event);
    return response;
  }
  twi.eventHandler = {
    start(repeated) {
      transact('start', { repeated });
      twi.completeStart();
    },
    stop() { transact('stop'); twi.completeStop(); },
    connectToSlave(address, write) {
      const { ack } = transact('address', { address, direction: write ? 'write' : 'read' });
      twi.completeConnect(!!ack);
    },
    writeByte(value) {
      const { ack } = transact('write_byte', { value });
      twi.completeWrite(ack);
    },
    readByte(ack) {
      const { value } = transact('read_byte', { master_ack: ack });
      twi.completeRead(value);
    },
  };
  return twi;
}
module.exports = { attachTwiAdapter };
