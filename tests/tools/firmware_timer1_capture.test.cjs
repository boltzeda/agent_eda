const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../../tools/firmware_workflow');
const avr = createRequire(path.join(root, 'emulator/package.json'))('avr8js');
const { attachTimer1Capture } = require(path.join(root, 'backends/atmega328p_avr8js/adapters/timer1_capture.cjs'));
function machine() {
  const cpu = new avr.CPU(new Uint16Array(1024));
  const port = new avr.AVRIOPort(cpu, avr.portBConfig);
  const timer = new avr.AVRTimer(cpu, avr.timer1Config);
  attachTimer1Capture(cpu, timer, port);
  return {cpu, port, timer};
}
test('captures selected edges, flags, interrupt mask and write-one-clear', () => {
  const {cpu, port, timer} = machine();
  cpu.writeData(0x81, 0x40); // rising
  cpu.writeData(0x6f, 0x20);
  timer.tcnt = 1234;
  port.setPin(0, true);
  assert.equal(cpu.data[0x86] | cpu.data[0x87] << 8, 1234);
  assert.ok(cpu.data[0x36] & 0x20);
  assert.ok(cpu.pendingInterrupts[0x14]);
  cpu.writeData(0x36, 0x20);
  assert.equal(cpu.data[0x36] & 0x20, 0);
  assert.ok(!cpu.pendingInterrupts[0x14]);
  timer.tcnt = 1400;
  port.setPin(0, false); // wrong edge
  assert.equal(cpu.data[0x86] | cpu.data[0x87] << 8, 1234);
  cpu.writeData(0x81, 0x00); // falling
  port.setPin(0, true);
  port.setPin(0, false);
  assert.equal(cpu.data[0x86] | cpu.data[0x87] << 8, 1400);
});
test('capture flag records masked events and enabling later queues interrupt', () => {
  const {cpu, port} = machine();
  cpu.writeData(0x81, 0x40);
  port.setPin(0, true);
  assert.ok(cpu.data[0x36] & 0x20);
  assert.ok(!cpu.pendingInterrupts[0x14]);
  cpu.writeData(0x6f, 0x20);
  assert.ok(cpu.pendingInterrupts[0x14]);
});
test('noise filter ignores short pulse and accepts stable edge', () => {
  const {cpu, port} = machine();
  cpu.writeData(0x81, 0xc0);
  port.setPin(0, true);
  cpu.cycles += 2;
  port.setPin(0, false);
  cpu.cycles += 5; cpu.tick();
  assert.equal(cpu.data[0x36] & 0x20, 0);
  port.setPin(0, true);
  cpu.cycles += 4; cpu.tick();
  assert.ok(cpu.data[0x36] & 0x20);
});
test('write zero preserves capture flag; disabling masks interrupt', () => {
  const {cpu, port} = machine();
  cpu.writeData(0x81, 0x40);
  port.setPin(0, true);
  cpu.writeData(0x36, 0);
  assert.ok(cpu.data[0x36] & 0x20);
  cpu.writeData(0x6f, 0x20);
  assert.ok(cpu.pendingInterrupts[0x14]);
  cpu.writeData(0x6f, 0);
  assert.ok(!cpu.pendingInterrupts[0x14]);
  assert.ok(cpu.data[0x36] & 0x20);
});
test('ignores PB0 capture when comparator or ICR-as-TOP is selected', () => {
  const {cpu, port} = machine();
  cpu.writeData(0x81, 0x40);
  cpu.data[0x50] = 0x04;
  port.setPin(0, true);
  assert.equal(cpu.data[0x36] & 0x20, 0);
  cpu.data[0x50] = 0;
  port.setPin(0, false);
  cpu.writeData(0x81, 0x58); // rising, waveform mode 12 (ICR1 as TOP)
  port.setPin(0, true);
  assert.equal(cpu.data[0x36] & 0x20, 0);
});
