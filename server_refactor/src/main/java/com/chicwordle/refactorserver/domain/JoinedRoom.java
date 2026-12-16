package com.chicwordle.refactorserver.domain;

import com.fasterxml.jackson.annotation.JsonUnwrapped;

// Only the creating/joining tab receives the credential. Room snapshots are public.
public record JoinedRoom<T>(@JsonUnwrapped T snapshot, String playerId, String resumeToken) {
}
