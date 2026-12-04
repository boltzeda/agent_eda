module.exports = function createLed(config, context) {
  const throughDriver = typeof config.driver === 'string' && Number.isInteger(config.channel);
  if (!throughDriver && typeof config.signal !== 'string') throw Error(`LED ${config.name} needs a gpio_output signal or driver channel`);
  return {
    type: config.type, component: config.component, note: config.note,
    read(property) {
      if (throughDriver && property === 'driver_sinking') return context.modelValue(config.driver, `channel_${config.channel}_sinking`);
      if (property === 'lit' && throughDriver) return context.modelValue(config.driver, `channel_${config.channel}_sinking`) && config.forward_biased_when_sinking === true;
      if (property === 'lit' && !throughDriver) return context.signalState(config.signal).active && config.forward_biased_when_active !== false;
      throw Error(`LED model does not expose ${property}`);
    },
  };
};
