module.exports = function createButton(config, context) {
  let pressed = false;
  if (typeof config.signal !== 'string') throw Error(`Button ${config.name} needs a gpio_input signal`);
  return {
    type: config.type, component: config.component, note: config.note,
    apply(action) {
      if (action !== 'press' && action !== 'release') throw Error(`Button action must be press or release`);
      pressed = action === 'press';
      context.driveSignal(config.signal, pressed);
    },
    read(property) {
      if (property === 'pressed') return pressed;
      throw Error(`Button model does not expose ${property}`);
    },
  };
};
