package com.chicwordle.refactorserver.domain;

import com.fasterxml.jackson.annotation.JsonUnwrapped;

// Only the create/join response carries the private credential. Room snapshots are public.
public record JoinedRoom<T>(@JsonUnwrapped T snapshot, String playerId, String resumeToken) {
}
