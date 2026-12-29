import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acquireCameraStream,
  buildCameraConstraintAttempts,
  classifyCameraError,
  forceStopAllCameras,
  getCameraHubSnapshot,
  getSharedCameraStream,
  releaseCameraStream,
  releaseOtherCameraOwners,
  setCameraHubAdapterForTests,
} from '../services/cameraAccessHub.ts';

function createFakeStream() {
  let stopped = false;
  const track = {
    readyState: 'live',
    stop() {
      this.readyState = 'ended';
      stopped = true;
    },
    addEventListener() {
      // no-op
    },
  };
  const stream = {
    getVideoTracks: () => [track],
    getTracks: () => [track],
    isStopped: () => stopped,
  };
  return stream as unknown as MediaStream & { isStopped: () => boolean };
}

test('cameraAccessHub reuses one singleton stream across multiple owners and ref-counts release', async () => {
  let calls = 0;
  const fake = createFakeStream();
  setCameraHubAdapterForTests({
    getUserMedia: async () => {
      calls += 1;
      return fake;
    },
    sleep: async () => {},
  });

  const s1 = await acquireCameraStream('hand_tracker', { facingMode: 'user' });
  const s2 = await acquireCameraStream('live_bg', { facingMode: 'environment' });
  const s3 = await acquireCameraStream('camera_scanner');

  assert.equal(calls, 1, 'Expected only ONE getUserMedia call across 3 owners');
  assert.equal(s1, s2);
  assert.equal(s2, s3);
  assert.equal(getSharedCameraStream(), fake);
  assert.deepEqual(getCameraHubSnapshot().owners.sort(), [
    'camera_scanner',
    'hand_tracker',
    'live_bg',
  ]);

  // Releasing scanner and live_bg keeps hardware track alive for hand_tracker
  releaseCameraStream('camera_scanner');
  releaseCameraStream('live_bg');
  assert.equal(fake.isStopped(), false);
  assert.equal(getCameraHubSnapshot().status, 'active');

  // Releasing the last owner stops hardware tracks cleanly
  releaseCameraStream('hand_tracker');
  assert.equal(fake.isStopped(), true);
  assert.equal(getSharedCameraStream(), null);
  assert.equal(getCameraHubSnapshot().status, 'idle');

  setCameraHubAdapterForTests(null);
});

test('cameraAccessHub deduplicates simultaneous acquireCameraStream requests', async () => {
  let calls = 0;
  const fake = createFakeStream();
  setCameraHubAdapterForTests({
    getUserMedia: async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return fake;
    },
    sleep: async () => {},
  });

  const [a, b] = await Promise.all([
    acquireCameraStream('hand_tracker'),
    acquireCameraStream('live_bg'),
  ]);

  assert.equal(calls, 1);
  assert.equal(a, b);
  forceStopAllCameras();
  assert.equal(fake.isStopped(), true);
  setCameraHubAdapterForTests(null);
});

test('cameraAccessHub falls back from ideal constraints to { video: true } on OverconstrainedError', async () => {
  const seenConstraints: MediaStreamConstraints[] = [];
  const fake = createFakeStream();
  setCameraHubAdapterForTests({
    getUserMedia: async (c) => {
      seenConstraints.push(c);
      if (seenConstraints.length < 3) {
        const err = new Error('Overconstrained');
        err.name = 'OverconstrainedError';
        throw err;
      }
      return fake;
    },
    sleep: async () => {},
  });

  const stream = await acquireCameraStream('hand_tracker', {
    facingMode: 'user',
    width: 640,
    height: 480,
  });

  assert.equal(stream, fake);
  assert.equal(seenConstraints.length, 3);
  assert.deepEqual(seenConstraints[2], { video: true, audio: false });
  forceStopAllCameras();
  setCameraHubAdapterForTests(null);
});

test('cameraAccessHub classifies permission denied without wasting retries', async () => {
  let calls = 0;
  setCameraHubAdapterForTests({
    getUserMedia: async () => {
      calls += 1;
      const err = new Error('Permission denied');
      err.name = 'NotAllowedError';
      throw err;
    },
    sleep: async () => {},
  });

  await assert.rejects(
    () => acquireCameraStream('hand_tracker'),
    (err: { code?: string; message?: string }) => {
      assert.equal(err.code, 'denied');
      assert.ok(err.message?.includes('Mouse Hand Mode'));
      return true;
    }
  );
  assert.equal(calls, 1);
  assert.equal(getCameraHubSnapshot().status, 'denied');
  assert.equal(getCameraHubSnapshot().permissionState, 'denied');
  setCameraHubAdapterForTests(null);
});

test('classifyCameraError maps browser DOMExceptions to clear user guidance', () => {
  assert.equal(classifyCameraError({ name: 'NotFoundError' }).code, 'unavailable');
  assert.equal(classifyCameraError({ name: 'NotReadableError' }).code, 'busy');
  assert.equal(classifyCameraError({ name: 'SecurityError' }).code, 'insecure');
  assert.equal(classifyCameraError({ name: 'PermissionDeniedError' }).code, 'denied');
  assert.equal(buildCameraConstraintAttempts({ facingMode: 'environment' }).length, 3);
});

test('releaseOtherCameraOwners shuts down secondary camera owners while keeping Live Camera + Hand Tracker alive', async () => {
  const fake = createFakeStream();
  setCameraHubAdapterForTests({
    getUserMedia: async () => fake,
    sleep: async () => {},
  });

  await acquireCameraStream('camera_scanner');
  await acquireCameraStream('live_3d_creator');
  await acquireCameraStream('hand_tracker');
  await acquireCameraStream('live_bg');

  releaseOtherCameraOwners(['hand_tracker', 'live_bg']);
  assert.deepEqual(getCameraHubSnapshot().owners.sort(), ['hand_tracker', 'live_bg']);
  assert.equal(fake.isStopped(), false);

  forceStopAllCameras();
  assert.equal(fake.isStopped(), true);
  assert.equal(getCameraHubSnapshot().owners.length, 0);
  setCameraHubAdapterForTests(null);
});
