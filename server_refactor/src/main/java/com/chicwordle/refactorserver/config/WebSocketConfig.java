package com.chicwordle.refactorserver.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import com.chicwordle.refactorserver.websocket.RoomGameWebSocketHandler;
import com.chicwordle.refactorserver.websocket.VersusWebSocketHandler;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private static final String[] ORIGINS = {"http://localhost:*", "http://127.0.0.1:*", "https://word.es9.app"};
    private final RoomGameWebSocketHandler coop;
    private final VersusWebSocketHandler versus;

    public WebSocketConfig(RoomGameWebSocketHandler coop, VersusWebSocketHandler versus) {
        this.coop = coop;
        this.versus = versus;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(coop, "/ws/game", "/ws/chat").setAllowedOriginPatterns(ORIGINS);
        registry.addHandler(versus, "/ws/versus", "/ws/versus/chat").setAllowedOriginPatterns(ORIGINS);
    }
}
