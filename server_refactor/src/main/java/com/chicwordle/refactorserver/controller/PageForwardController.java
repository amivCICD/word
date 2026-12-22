package com.chicwordle.refactorserver.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageForwardController {

    @GetMapping({"/multiplayer", "/multiplayer/"})
    public String multiplayer() {
        return "forward:/multiplayer/index.html";
    }

    @GetMapping("/multi_player_refactor")
    public String multiPlayerRefactorRoot() {
        return "forward:/multi_player_refactor/index.html";
    }

    @GetMapping("/multi_player_refactor/")
    public String multiPlayerRefactorSlash() {
        return "forward:/multi_player_refactor/index.html";
    }

    @GetMapping("/multi_player")
    public String multiPlayerRoot() {
        return "forward:/multi_player/index.html";
    }

    @GetMapping("/multi_player/")
    public String multiPlayerSlash() {
        return "forward:/multi_player/index.html";
    }

    @GetMapping({"/versus_refactor", "/versus_refactor/"})
    public String versusRefactor() {
        return "forward:/versus_refactor/index.html";
    }
}
