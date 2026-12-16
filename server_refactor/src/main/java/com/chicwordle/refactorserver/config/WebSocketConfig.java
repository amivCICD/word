package com.chicwordle.refactorserver.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import com.chicwordle.refactorserver.websocket.RoomGameWebSocketHandler;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private static final String[] ORIGINS = {"http://localhost:*", "http://127.0.0.1:*", "https://word.es9.app"};
    private final RoomGameWebSocketHandler coop;

    public WebSocketConfig(RoomGameWebSocketHandler coop) {
        this.coop = coop;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(coop, "/ws/game", "/ws/chat").setAllowedOriginPatterns(ORIGINS);
    }
}
