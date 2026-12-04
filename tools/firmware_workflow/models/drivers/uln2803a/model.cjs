module.exports = function createUln2803a(config, context) {
  if (!config.channels || typeof config.channels !== 'object') throw Error(`ULN2803A ${config.name} needs a channel map`);
  return {
    type: config.type, component: config.component, note: config.note,
    read(property) {
      const match = /^channel_(\d+)_sinking$/.exec(property);
      if (!match) throw Error(`ULN2803A does not expose ${property}`);
      const channel = match[1];
      const input = config.channels[channel];
      if (!input) throw Error(`ULN2803A channel ${channel} is not wired`);
      const state = context.signalState(input);
      return state.driven && state.active === (config.input_active_level !== false);
    },
  };
};
