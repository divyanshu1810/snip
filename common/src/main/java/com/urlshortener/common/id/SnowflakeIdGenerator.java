package com.urlshortener.common.id;

import java.util.concurrent.atomic.AtomicLong;

/**
 * Snowflake-inspired distributed unique ID generator.
 * <p>
 * 64-bit ID structure:
 * <pre>
 * | 1 bit unused | 41 bits timestamp | 10 bits worker ID | 12 bits sequence |
 * </pre>
 * <ul>
 *   <li>Timestamp: milliseconds since custom epoch (2024-01-01), ~69 years</li>
 *   <li>Worker ID: 0–1023, identifies the instance</li>
 *   <li>Sequence: 0–4095, per-millisecond counter</li>
 * </ul>
 * <p>
 * Generates up to 4096 unique IDs per millisecond per worker.
 * IDs are roughly time-ordered and globally unique without coordination.
 */
public class SnowflakeIdGenerator {

    // Custom epoch: 2024-01-01T00:00:00Z
    private static final long EPOCH = 1704067200000L;

    private static final int WORKER_ID_BITS = 10;
    private static final int SEQUENCE_BITS = 12;

    private static final long MAX_WORKER_ID = (1L << WORKER_ID_BITS) - 1;  // 1023
    private static final long MAX_SEQUENCE = (1L << SEQUENCE_BITS) - 1;    // 4095

    private static final int WORKER_ID_SHIFT = SEQUENCE_BITS;
    private static final int TIMESTAMP_SHIFT = SEQUENCE_BITS + WORKER_ID_BITS;

    private final long workerId;
    private final AtomicLong lastTimestamp = new AtomicLong(-1L);
    private final AtomicLong sequence = new AtomicLong(0L);

    /**
     * Create a new Snowflake generator for the given worker ID.
     *
     * @param workerId must be 0–1023
     */
    public SnowflakeIdGenerator(long workerId) {
        if (workerId < 0 || workerId > MAX_WORKER_ID) {
            throw new IllegalArgumentException(
                    "Worker ID must be between 0 and " + MAX_WORKER_ID + ", got: " + workerId);
        }
        this.workerId = workerId;
    }

    /**
     * Generate the next unique ID.
     *
     * @return a 64-bit unique ID
     */
    public synchronized long nextId() {
        long currentTimestamp = System.currentTimeMillis();

        if (currentTimestamp < lastTimestamp.get()) {
            throw new RuntimeException(
                    "Clock moved backwards. Refusing to generate ID for "
                            + (lastTimestamp.get() - currentTimestamp) + " milliseconds");
        }

        if (currentTimestamp == lastTimestamp.get()) {
            long seq = sequence.incrementAndGet() & MAX_SEQUENCE;
            if (seq == 0) {
                // Sequence exhausted for this millisecond — wait for next ms
                currentTimestamp = waitNextMillis(currentTimestamp);
            }
            sequence.set(seq);
        } else {
            sequence.set(0);
        }

        lastTimestamp.set(currentTimestamp);

        return ((currentTimestamp - EPOCH) << TIMESTAMP_SHIFT)
                | (workerId << WORKER_ID_SHIFT)
                | sequence.get();
    }

    private long waitNextMillis(long currentTimestamp) {
        long timestamp = System.currentTimeMillis();
        while (timestamp <= currentTimestamp) {
            timestamp = System.currentTimeMillis();
        }
        return timestamp;
    }
}
