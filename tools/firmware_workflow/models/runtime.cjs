// Model discovery and lifecycle. The MCU runner interacts only through this API.
const path = require('node:path');
const { validatePeripheralEvent } = require('./interfaces/peripheral_event.cjs');

const registry = {
  button: './digital/button/model.cjs',
  led: './digital/led/model.cjs',
  uln2803a: './drivers/uln2803a/model.cjs',
  dc_motor_load: './loads/dc_motor/model.cjs',
  buzzer_load: './loads/buzzer/model.cjs',
  i2c_register_device: './buses/i2c_register_device/model.cjs',
  bme280: './sensors/bme280/model.cjs',
  bmp280: './sensors/bmp280/model.cjs',
  embedgym_bme280: './vendor/embedgym_adapter/i2c/model.cjs',
  embedgym_bmp280: './vendor/embedgym_adapter/i2c/model.cjs',
  embedgym_mpu6050: './vendor/embedgym_adapter/i2c/model.cjs',
  embedgym_hcsr04: './vendor/embedgym_adapter/stream/model.cjs',
  embedgym_ds18b20: './vendor/embedgym_adapter/stream/model.cjs',
  embedgym_pa1616s: './vendor/embedgym_adapter/stream/model.cjs',
  spi_exchange_device: './buses/spi_exchange_device/model.cjs',
};

function createModelRuntime(configs, io) {
  const models = new Map();
  const activeI2cDevices = new Map();
  const context = {
    ...io,
    modelValue(name, property) {
      const model = models.get(name);
      if (!model) throw Error(`Model ${name} is not configured`);
      return model.read(property);
    },
  };
  for (const config of configs) {
    if (!config || typeof config.name !== 'string' || typeof config.type !== 'string') {
      throw Error('Each device model needs string name and type fields');
    }
    if (models.has(config.name)) throw Error(`Duplicate device model ${config.name}`);
    const modulePath = registry[config.type];
    if (!modulePath) throw Error(`No peripheral model is registered for type ${config.type}`);
    const create = require(path.join(__dirname, modulePath));
    models.set(config.name, create(config, context));
  }
  return {
    has(name) { return models.has(name); },
    apply(name, action) {
      const model = models.get(name);
      if (!model.apply) throw Error(`Model ${name} does not accept actions`);
      model.apply(action);
    },
    observe(name, property) {
      const model = models.get(name);
      if (typeof model.read !== 'function') throw Error(`Model ${name} does not expose observable state`);
      const actual = model.read(property);
      return { actual, model: model.type, component: model.component };
    },
    notes() { return [...models.values()].map(model => model.note).filter(Boolean); },
    i2cDevice(address) { return [...models.values()].find(m => m.bus === 'i2c' && m.address === address) || null; },
    spiDevice(selectedName) { return [...models.values()].find(m => m.bus === 'spi' && (!m.chipSelectSignal || m.chipSelectSignal === selectedName)) || null; },
    busDevices() { return [...models.values()].filter(m => m.bus); },
    dispatchPeripheralEvent(event) {
      if (!validatePeripheralEvent(event)) throw Error('Peripheral runtime requires a valid shared event');
      if (event.kind === 'pin') {
        for (const model of models.values()) model.handleEvent?.(event);
        return {};
      }
      const { interface: protocol, operation, endpoint, data, bus } = event;
      if (protocol === 'i2c') {
        if (operation === 'start') {
          if (!data.repeated) activeI2cDevices.delete(bus);
          activeI2cDevices.get(bus)?.handleEvent(event);
          return {};
        }
        if (operation === 'address') {
          const model = [...models.values()].find(m => m.bus === 'i2c' && m.busName === bus && m.address === data.address);
          if (model) activeI2cDevices.set(bus, model);
          else activeI2cDevices.delete(bus);
          return model ? model.handleEvent(event) : { ack: false };
        }
        const active = activeI2cDevices.get(bus);
        if (active) {
          const result = active.handleEvent(event) || {};
          if (operation === 'stop') activeI2cDevices.delete(bus);
          return result;
        }
        if (operation === 'stop') activeI2cDevices.delete(bus);
        return operation === 'write_byte' ? { ack: false } : operation === 'read_byte' ? { value: 0xff } : {};
      }
      if (protocol === 'spi' && operation === 'transfer') {
        const selected = [...models.values()].filter(model => model.bus === 'spi' && model.busName === bus &&
          (!model.chipSelectSignal || context.signalState(model.chipSelectSignal).active));
        if (selected.length > 1) throw Error(`More than one SPI model is selected on bus ${bus}`);
        if (!selected.length) return { rx: 0xff, selected: false };
        return { ...selected[0].handleEvent(event), selected: true, component: selected[0].component };
      }
      if (protocol === 'uart' && operation === 'tx_byte') {
        for (const model of models.values()) {
          if (model.bus === 'uart' && model.busName === bus) model.handleEvent(event);
        }
      }
      return {};
    },
    watchedPinSignals() {
      return configs.filter(model => model.type === 'embedgym_ds18b20').map(model => model.signal);
    },
  };
}

module.exports = { createModelRuntime };
