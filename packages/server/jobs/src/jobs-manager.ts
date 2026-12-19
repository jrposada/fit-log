import Logger from '@jrposada/server-logger/logger';

/** Started and stopped by the app's entry point, like its own `Lifecycle`. */
export type Lifecycle = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
};

function batch<T>(items: T[], batchSize: number): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }
  return batches.length ? batches : [items];
}

export type JobsManagerOptions = {
  queues: Lifecycle[];
  workers: Lifecycle[];
};

/**
 * Owns every background worker/queue in an app. The app's entry point only
 * ever talks to this one `Lifecycle`: adding a new job type means adding it
 * to the app's registry, not touching the entry point again.
 */
export function createJobsManager({
  queues: allQueues,
  workers: allWorkers,
}: JobsManagerOptions): Lifecycle {
  async function start(): Promise<void> {
    let count = 0;

    const batches = batch(allWorkers, 10);
    Logger.info(
      `Stopping workers ${allWorkers.length} (${batches.length} batches)...`
    );
    for (const workers of batches) {
      Logger.info(
        `Starting workers - ${count} | ${workers.length} (done | current batch)...`
      );
      await Promise.allSettled(workers.map((worker) => worker.start()));
      count += workers.length;
    }

    Logger.info('Workers ready');
  }

  async function stop(): Promise<void> {
    let workersCount = 0;

    const workersBatches = batch(allWorkers, 10);
    Logger.info(
      `Stopping workers ${allWorkers.length} (${workersBatches.length} batches)...`
    );
    for (const workers of workersBatches) {
      Logger.info(
        `Stopping workers - ${workersCount} | ${workers.length} (done | current batch)...`
      );
      await Promise.allSettled(workers.map((worker) => worker.stop()));
      workersCount += workers.length;
    }

    Logger.info('Workers stopped');

    let queuesCount = 0;

    const queuesBatches = batch(allQueues, 10);
    Logger.info(
      `Stopping workers ${allQueues.length} (${queuesBatches.length} batches)...`
    );
    for (const queues of queuesBatches) {
      Logger.info(
        `Stopping workers - ${queuesCount} | ${queues.length} (done | current batch)...`
      );
      await Promise.allSettled(queues.map((queue) => queue.stop()));
      queuesCount += queues.length;
    }

    Logger.info('Queues stopped');
  }

  return { start, stop };
}
