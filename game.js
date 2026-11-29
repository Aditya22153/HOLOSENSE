function asyncGeneratorStep(gen, resolve, reject, _next, _throw, key, arg) {
    try {
        var info = gen[key](arg);
        var value = info.value;
    } catch (error) {
        reject(error);
        return;
    }
    if (info.done) {
        resolve(value);
    } else {
        Promise.resolve(value).then(_next, _throw);
    }
}
function _async_to_generator(fn) {
    return function() {
        var self = this, args = arguments;
        return new Promise(function(resolve, reject) {
            var gen = fn.apply(self, args);
            function _next(value) {
                asyncGeneratorStep(gen, resolve, reject, _next, _throw, "next", value);
            }
            function _throw(err) {
                asyncGeneratorStep(gen, resolve, reject, _next, _throw, "throw", err);
            }
            _next(undefined);
        });
    };
}
function _class_call_check(instance, Constructor) {
    if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
    }
}
function _defineProperties(target, props) {
    for(var i = 0; i < props.length; i++){
        var descriptor = props[i];
        descriptor.enumerable = descriptor.enumerable || false;
        descriptor.configurable = true;
        if ("value" in descriptor) descriptor.writable = true;
        Object.defineProperty(target, descriptor.key, descriptor);
    }
}
function _create_class(Constructor, protoProps, staticProps) {
    if (protoProps) _defineProperties(Constructor.prototype, protoProps);
    if (staticProps) _defineProperties(Constructor, staticProps);
    return Constructor;
}
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
function _object_spread(target) {
    for(var i = 1; i < arguments.length; i++){
        var source = arguments[i] != null ? arguments[i] : {};
        var ownKeys = Object.keys(source);
        if (typeof Object.getOwnPropertySymbols === "function") {
            ownKeys = ownKeys.concat(Object.getOwnPropertySymbols(source).filter(function(sym) {
                return Object.getOwnPropertyDescriptor(source, sym).enumerable;
            }));
        }
        ownKeys.forEach(function(key) {
            _define_property(target, key, source[key]);
        });
    }
    return target;
}
function _ts_generator(thisArg, body) {
    var f, y, t, g, _ = {
        label: 0,
        sent: function() {
            if (t[0] & 1) throw t[1];
            return t[1];
        },
        trys: [],
        ops: []
    };
    return g = {
        next: verb(0),
        "throw": verb(1),
        "return": verb(2)
    }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
    }), g;
    function verb(n) {
        return function(v) {
            return step([
                n,
                v
            ]);
        };
    }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while(_)try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [
                op[0] & 2,
                t.value
            ];
            switch(op[0]){
                case 0:
                case 1:
                    t = op;
                    break;
                case 4:
                    _.label++;
                    return {
                        value: op[1],
                        done: false
                    };
                case 5:
                    _.label++;
                    y = op[1];
                    op = [
                        0
                    ];
                    continue;
                case 7:
                    op = _.ops.pop();
                    _.trys.pop();
                    continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                        _ = 0;
                        continue;
                    }
                    if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                        _.label = op[1];
                        break;
                    }
                    if (op[0] === 6 && _.label < t[1]) {
                        _.label = t[1];
                        t = op;
                        break;
                    }
                    if (t && _.label < t[2]) {
                        _.label = t[2];
                        _.ops.push(op);
                        break;
                    }
                    if (t[2]) _.ops.pop();
                    _.trys.pop();
                    continue;
            }
            op = body.call(thisArg, _);
        } catch (e) {
            op = [
                6,
                e
            ];
            y = 0;
        } finally{
            f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return {
            value: op[0] ? op[1] : void 0,
            done: true
        };
    }
}
import * as THREE from 'three';
import { GLTFLoader } from 'three/loaders/GLTFLoader.js';
import { HandLandmarker, FilesetResolver } from 'https://esm.sh/@mediapipe/tasks-vision@0.10.14';
import { AudioManager } from './audioManager.js'; // Import the AudioManager
import { SpeechManager } from './SpeechManager.js'; // Import SpeechManager

// ---------- HOLOSENSE: synthesized sound effects (no audio files needed) ----------
class HoloSfx {
    constructor() { this.ctx = null; }
    _c() {
        if (!this.ctx) {
            try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
        }
        return this.ctx;
    }
    resume() { var c = this._c(); if (c && c.state === 'suspended') c.resume(); }
    tone(freq, dur, type, vol, slideTo, delay) {
        var c = this._c();
        if (!c || c.state !== 'running') return;
        var t = c.currentTime + (delay || 0);
        var o = c.createOscillator();
        var g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || 0.04, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.03);
    }
    boot() {
        this.tone(90, 1.0, 'sawtooth', 0.03, 700);
        this.tone(520, 0.14, 'sine', 0.05, null, 0.85);
        this.tone(780, 0.28, 'sine', 0.05, null, 0.97);
    }
    start(kind) {
        var map = { drag: [520, 800], rotate: [330, 520], grow: [620, 930], shrink: [620, 930], resize: [620, 930], animate: [440, 660], explode: [380, 760] };
        var f = map[kind] || [500, 700];
        this.tone(f[0], 0.12, 'triangle', 0.045, f[1]);
    }
    release() { this.tone(520, 0.14, 'triangle', 0.035, 240); }
    tick(sizePct) {
        var f = Math.max(380, Math.min(1500, 300 + sizePct * 3));
        this.tone(f, 0.05, 'square', 0.015);
    }
    confirm() { this.tone(700, 0.07, 'sine', 0.045); this.tone(1050, 0.1, 'sine', 0.045, null, 0.07); }
}

const HOLO_CSS = `
#boot-screen{position:absolute;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(ellipse at 50% 40%,#0a1226 0%,#04060c 70%);color:#d8e6f5;
  font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;transition:opacity .7s ease;}
#boot-screen.hide{opacity:0;pointer-events:none;}
.boot-core{display:flex;flex-direction:column;align-items:center;gap:16px;width:min(320px,80vw);}
.boot-logo{width:72px;height:72px;filter:drop-shadow(0 0 14px rgba(0,229,255,.7));animation:bootSpin 3.2s ease-in-out infinite;}
.boot-name{font-weight:700;font-size:1.6rem;letter-spacing:.32em;color:#00e5ff;text-shadow:0 0 18px rgba(0,229,255,.6);padding-left:.32em;}
.boot-bar{width:100%;height:3px;background:rgba(0,229,255,.15);border-radius:2px;overflow:hidden;}
#boot-fill{height:100%;width:4%;background:linear-gradient(90deg,#7c5cff,#00e5ff);box-shadow:0 0 12px #00e5ff;transition:width .45s ease;}
#boot-status{font-size:.85rem;color:#7f93ad;letter-spacing:.05em;min-height:1.2em;}
@keyframes bootSpin{0%,100%{transform:rotateY(0deg) scale(1)}50%{transform:rotateY(180deg) scale(1.06)}}
#fx-overlay{position:absolute;inset:0;z-index:2;pointer-events:none;
  background:radial-gradient(ellipse at center,transparent 52%,rgba(2,6,14,.78) 100%),
  repeating-linear-gradient(0deg,rgba(0,229,255,.05) 0,rgba(0,229,255,.05) 1px,transparent 1px,transparent 3px);}
#holo-hud{position:absolute;left:14px;bottom:14px;z-index:3;display:flex;align-items:center;gap:12px;padding:8px 14px 8px 10px;
  background:rgba(10,18,36,.62);border:1px solid rgba(0,229,255,.4);border-radius:6px;
  box-shadow:0 0 18px rgba(0,229,255,.14);font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;color:#d8e6f5;pointer-events:none;
  transition:border-color .2s,box-shadow .2s;}
#holo-hud.active{border-color:#00e5ff;box-shadow:0 0 22px rgba(0,229,255,.4);}
#hud-icon{width:34px;height:34px;color:#00e5ff;flex:none;transition:transform .25s ease;}
#holo-hud.active #hud-icon{transform:scale(1.12);filter:drop-shadow(0 0 6px #00e5ff);}
#hud-gesture{font-weight:600;font-size:.95rem;letter-spacing:.04em;color:#00e5ff;}
#hud-stats{font-size:.75rem;color:#7f93ad;margin-top:2px;white-space:nowrap;}
/* ===== NEW: voice status line inside the HUD pill ===== */
#hud-voice{display:flex;align-items:center;gap:6px;font-size:.72rem;color:#9b8cff;white-space:nowrap;
  max-height:0;opacity:0;overflow:hidden;margin-top:0;transition:opacity .25s ease,max-height .25s ease,margin-top .25s ease;}
#hud-voice.show{max-height:1.4em;opacity:1;margin-top:3px;}
#hud-voice::before{content:"";width:6px;height:6px;border-radius:50%;background:#9b8cff;box-shadow:0 0 6px #9b8cff;flex:none;}
/* ===== END NEW ===== */
/* ===== NEW: HOLO-EXPLORER style control panel + part labels ===== */
#ctl-panel{position:absolute;top:58px;right:10px;z-index:30;display:flex;flex-direction:column;align-items:flex-end;gap:6px;
  font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;}
#ctl-panel .ctl-btn{box-sizing:border-box;min-width:158px;padding:5px 11px;margin:0;cursor:pointer;font:600 .68rem "Chakra Petch","Segoe UI",system-ui,sans-serif;
  letter-spacing:.12em;text-transform:uppercase;text-align:right;color:#7fe0ff;background:rgba(8,30,52,.88);border:1px solid rgba(80,200,255,.55);
  border-radius:2px;box-shadow:0 0 10px rgba(53,208,255,.2);}
#ctl-panel .ctl-btn:hover{background:rgba(16,60,96,.92);border-color:#35d0ff;}
#ctl-panel .ctl-static{cursor:default;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
#ctl-panel .ctl-dim{display:flex;align-items:center;justify-content:flex-end;gap:8px;cursor:default;}
#ctl-panel input[type=range]{width:84px;accent-color:#35d0ff;background:transparent;border:0;box-shadow:none;padding:0;}
#part-labels{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden;}
.part-label{position:absolute;display:none;transform:translate(12px,-50%);padding:2px 7px;white-space:nowrap;
  font:600 .68rem "Chakra Petch","Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#aeeaff;background:rgba(8,30,52,.85);
  border:1px solid rgba(80,200,255,.5);border-radius:2px;}
.part-label.info{color:#fff;border-color:#35d0ff;box-shadow:0 0 14px rgba(53,208,255,.55);font-size:.78rem;}
/* ===== END NEW ===== */
#upload-btn{position:absolute;right:14px;bottom:14px;z-index:30;display:flex;align-items:center;gap:8px;padding:9px 14px;cursor:pointer;
  font:600 .85rem "Chakra Petch","Segoe UI",system-ui,sans-serif;letter-spacing:.04em;color:#d8e6f5;background:rgba(10,18,36,.62);
  border:1px solid rgba(0,229,255,.45);border-radius:6px;
  box-shadow:0 0 18px rgba(0,229,255,.14);transition:border-color .15s,box-shadow .15s,background .15s;}
#upload-btn:hover{border-color:#00e5ff;box-shadow:0 0 18px rgba(0,229,255,.4);background:rgba(0,229,255,.1);}
#upload-btn:focus-visible{outline:2px solid #00e5ff;outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.boot-logo{animation:none}#boot-screen{transition:none}}
@media (max-width:600px){#hud-stats{display:none}}
`;
const HUD_ICONS = {
    ready: '<circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    drag: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 3v5h-5"/>',
    grow: '<path d="M6 18L18 6M18 6h-7M18 6v7"/>',
    shrink: '<path d="M18 6L6 18M6 18h7M6 18v-7"/>',
    resize: '<path d="M4 4l6 6M4 4h5M4 4v5M20 20l-6-6M20 20h-5M20 20v-5"/>',
    animate: '<path d="M8 5l11 7-11 7z"/>',
    explode: '<path d="M12 12L5 5M5 5h4M5 5v4M12 12l7-7M19 5h-4M19 5v4M12 12l-7 7M5 19h4M5 19v-4M12 12l7 7M19 19h-4M19 19v-4"/>' // NEW
};
const HUD_LABELS = { ready: 'Ready', drag: 'Dragging', rotate: 'Rotating', grow: 'Growing', shrink: 'Shrinking', resize: 'Resizing', animate: 'Animate mode', explode: 'Exploding' };

export var Game = /*#__PURE__*/ function() {
    "use strict";
    function Game(renderDiv) {
        var _this = this;
        _class_call_check(this, Game);
        this.renderDiv = renderDiv;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.videoElement = null;
        this.handLandmarker = null;
        this.lastVideoTime = -1;
        this.hands = []; // Stores data about detected hands (landmarks, anchor position, line group)
        this.handLineMaterial = null; // Material for hand lines
        this.fingertipMaterialHand1 = null; // Material for first hand's fingertip circles (blue)
        this.fingertipMaterialHand2 = null; // Material for second hand's fingertip circles (green)
        this.fingertipLandmarkIndices = [
            0,
            4,
            8,
            12,
            16,
            20
        ]; // WRIST + TIP landmarks
        this.handConnections = null; // Landmark connection definitions
        // this.handCollisionRadius = 30; // Conceptual radius for hand collision, was 25 (sphere radius) - Not needed for template
        this.gameState = 'loading'; // loading, ready, tracking, error
        this.gameOverText = null; // Will be repurposed or simplified
        this.clock = new THREE.Clock();
        this.audioManager = new AudioManager(); // Create an instance of AudioManager
        this.lastLandmarkPositions = [
            [],
            []
        ]; // Store last known smoothed positions for each hand's landmarks
        this.smoothingFactor = 0.35; // Alpha for exponential smoothing (0 < alpha <= 1). Smaller = more smoothing.
        this.loadedModels = {};
        this.pandaModel = null; // Add reference for the Panda model
        this.animationMixer = null; // For Stan model animations
        this.animationClips = []; // To store all animation clips from the model
        this.animationActions = {}; // To store animation actions by name or index
        this.currentAction = null; // To keep track of the currently playing animation action
        this.speechManager = null;
        this.speechBubble = null;
        this.speechBubbleTimeout = null;
        this.isSpeechActive = false; // Track if speech recognition is active for styling
        this.grabbingHandIndex = -1; // -1: no hand, 0: first hand, 1: second hand grabbing
        this.pickedUpModel = null; // Reference to the model being dragged
        this.modelDragOffset = new THREE.Vector3(); // Offset between model and pinch point in 3D
        this.modelGrabStartDepth = 0; // To store the model's Z depth when grabbed
        this.interactionMode = 'drag'; // 'drag', 'rotate', 'scale', 'animate' - Default to drag
        this.interactionModeButtons = {}; // To store references to mode buttons
        this.loadedDroppedModelData = null; // To temporarily store parsed GLTF data
        this.interactionModeColors = {
            drag: {
                base: '#00FFFF',
                text: '#000000',
                hand: new THREE.Color('#00FFFF')
            },
            rotate: {
                base: '#FF00FF',
                text: '#FFFFFF',
                hand: new THREE.Color('#FF00FF')
            },
            scale: {
                base: '#FFFF00',
                text: '#000000',
                hand: new THREE.Color('#FFFF00')
            },
            animate: {
                base: '#FFA500',
                text: '#000000',
                hand: new THREE.Color('#FFA500')
            } // Orange
        };
        this.rotateLastHandX = null; // Stores the last hand X position for rotation calculation
        this.rotateSensitivity = 0.014; // Adjust for faster/slower rotation
        this.scaleInitialPinchDistance = null; // Stores the initial distance between two pinching hands
        this.scaleInitialModelScale = null; // Stores the model's scale when scaling starts
        this.scaleSensitivity = 0.02; // Adjust for faster/slower scaling - Increased from 0.02 to 0.05
        this.grabbingPulseSpeed = 8; // Speed of the grab pulse animation
        this.grabbingPulseAmplitude = 0.5; // How much the scale increases (e.g., 0.5 means 50% bigger at peak)
        this.pulseBaseScale = 1.0; // Base scale for non-pulsing and start of pulse
        this.fingertipDefaultOpacity = 0.7; // Default opacity for hand landmarks (Reduced from 0.6)
        this.fingertipGrabOpacity = 1.0; // Opacity when hand is actively grabbing/interacting
        this.instructionTextElement = document.querySelector("#instruction-text"); // DOM element for instruction text
        this.interactionModeInstructions = {
            drag: "Pinch near the model, then move your hand to drag it",
            rotate: "Open your palm and move your hand to rotate",
            scale: "Thumbs up to grow the model, thumbs down to shrink it",
            animate: "Pinch and move your hand up or down to change animation", // Updated instruction
            explode: "Open both palms: pull apart to explode, push together to assemble" // NEW
        };
        this.animationControlHandIndex = -1; // Index of the hand controlling animation scrolling
        this.animationControlInitialPinchY = null; // Initial Y position of the pinch for animation scrolling
        this.enabledModes = { drag: true, rotate: true, scale: true, explode: true }; // Voice can switch these on/off
        this.palmHoldFrames = 0; // Consecutive frames an open palm has been held
        this.thumbHoldFrames = 0; // Consecutive frames the same thumb direction has been held
        this.returnToOriginal = { rotation: true, position: false, delay: 0.25, speed: 5 }; // ONLY the angle returns to original; position stays exactly where you leave it
        this.idleTime = 0; // Seconds since the last gesture ended
        // ===== NEW: EXPLODED VIEW state =====
        this.explodeParts = []; // [{ mesh, orig, dir, dirLocal, d, mag }] for every separable sub-mesh
        this.explodeFactor = 0; // Current explode amount 0..1 (eased)
        this.explodeTarget = 0; // Where explodeFactor is heading (set by voice or two-palm gesture)
        this.explodeBlockedReason = '';
        this._appliedExplode = 0;
        this.explodeGestureStartGap = null; // Palm gap when the two-palm gesture began
        this.explodeGestureStartFactor = 0;
        this.isExploding = false; // True while the two-palm gesture is active
        this.bothPalmFrames = 0; // Consecutive frames both palms have been open
        // ===== NEW: HOLO-EXPLORER state (control panel, part pull-out, twist / clap gestures) =====
        this.videoDim = 40;
        this.videoBW = false;
        this.labelsOn = false;
        this.pullPart = null; // Exploded part currently pinched and being pulled out
        this.pullTargetWorld = new THREE.Vector3();
        this.pullOffset = new THREE.Vector2();
        this.pullStartPinch = new THREE.Vector2();
        this.pullStartTime = 0;
        this.infoPart = null; // Part whose info label is showing (pinch and hold still)
        this.lastTwistFire = -10000;
        this.lastClapFire = -10000;
        this.gapHistory = [];
        // ===== END NEW =====
        // ===== END NEW =====
        // ===== NEW: voice command state (x-ray / wireframe / views) =====
        this.xrayOn = false;
        this.wireframeOn = false;
        this.originalMaterials = null; // Map(mesh -> original material), saved while X-ray is on
        this.xrayMaterial = null;
        this.viewTween = null; // Smooth transition target { pos, quat, scale } set by voice views
        this.holdPose = false; // Keeps a voice-selected view from being undone by return-to-original
        this.showCore = false; // The bright light at the middle of the model (set true to bring it back)
        this.voiceStatusTimeout = null;
        // ===== END NEW =====
        this.dragTarget = null; // Where the dragged model should be (eased toward every render frame)
        this.dragOffset = new THREE.Vector3();
        this.scaleTarget = null; // Target uniform scale (eased every render frame)
        this.rotPendingYaw = 0; // Rotation still to be applied (radians)
        this.rotPendingPitch = 0;
        this.lastThumbDir = 0; // 1 = thumbs up, -1 = thumbs down, 0 = none
        this.thumbScaleRate = 0.022; // Size change per frame while a thumb is held
        this.rotVelX = 0; // Smoothed hand velocity used for rotation
        this.rotVelY = 0;
        this.lastVoiceText = '';
        this.lastVoiceTime = 0;
        this.voiceFlashTimeout = null;
        this.sfx = new HoloSfx();
        this.handTrails = [{ last: 0, tips: {} }, { last: 0, tips: {} }];
        this.holoUniforms = { uTime: { value: 0 }, uGlow: { value: 0 } };
        this.holoRing = null;
        this.activeGesture = 'ready';
        this.hudFrame = 0;
        this.lastSizeStep = 0;
        this.animationScrollThreshold = 70; // Pixels of vertical movement to trigger an animation change (Reduced from 50)
        // Initialize asynchronously
        this._init().catch(function(error) {
            console.error("Initialization failed:", error);
            _this._showError("Initialization failed. Check console.");
        });
    }
    _create_class(Game, [
        {
            key: "_init",
            value: function _init() {
                var _this = this;
                return _async_to_generator(function() {
                    return _ts_generator(this, function(_state) {
                        switch(_state.label){
                            case 0:
                                _this._setupDOM(); // Sets up basic DOM, including speech bubble container
                                _this._setupThree();
                                _this._setupSpeechRecognition(); // Initialize SpeechManager
                                _this._bootStatus("Loading 3D model", 18);
                                return [
                                    4,
                                    _this._loadAssets()
                                ];
                            case 1:
                                _state.sent(); // Add asset loading step
                                _this._bootStatus("Starting camera and hand tracking", 45);
                                return [
                                    4,
                                    _this._setupHandTracking()
                                ];
                            case 2:
                                _state.sent(); // This needs to complete before we can proceed
                                _this._bootStatus("Warming up voice control", 85);
                                // Ensure webcam is playing before starting game logic dependent on it
                                return [
                                    4,
                                    _this.videoElement.play()
                                ];
                            case 3:
                                _state.sent();
                                _this.audioManager.resumeContext(); // Resume audio context as game starts automatically
                                _this.speechManager.requestPermissionAndStart(); // Start speech recognition
                                _this.clock.start(); // Start the main clock as game starts automatically
                                window.addEventListener('resize', _this._onResize.bind(_this));
                                _this.gameState = 'tracking'; // Change state to tracking to start immediately
                                _this._bootStatus("Online", 100);
                                _this.sfx.boot();
                                setTimeout(function() { _this._hideBoot(); }, 600);
                                _this._animate(); // Start the animation loop (it will check state)
                                return [
                                    2
                                ];
                        }
                    });
                })();
            }
        },
        {
            key: "_setupDOM",
            value: function _setupDOM() {
                var _this = this;
                this.renderDiv.style.position = 'relative';
                this.renderDiv.style.width = '100vw'; // Use viewport units for fullscreen
                this.renderDiv.style.height = '100vh';
                this.renderDiv.style.overflow = 'hidden';
                this.renderDiv.style.background = '#111'; // Fallback background
                // Start Screen Overlay and related DOM elements (title, instructions, loading text) removed.
                // --- End Start Screen Overlay ---
                this.videoElement = document.createElement('video');
                this.videoElement.style.position = 'absolute';
                this.videoElement.style.top = '0';
                this.videoElement.style.left = '0';
                this.videoElement.style.width = '100%';
                this.videoElement.style.height = '100%';
                this.videoElement.style.objectFit = 'cover';
                this.videoElement.style.transform = 'scaleX(-1)'; // Mirror view for intuitive control
                this.videoElement.autoplay = true;
                this.videoElement.muted = true; // Mute video to avoid feedback loops if audio was captured
                this.videoElement.playsInline = true;
                this.videoElement.style.zIndex = '0'; // Ensure video is behind THREE canvas
                this.renderDiv.appendChild(this.videoElement);
                // Container for Status text (formerly Game Over) and restart hint
                this.gameOverContainer = document.createElement('div');
                this.gameOverContainer.style.position = 'absolute';
                this.gameOverContainer.style.top = '50%';
                this.gameOverContainer.style.left = '50%';
                this.gameOverContainer.style.transform = 'translate(-50%, -50%)';
                this.gameOverContainer.style.zIndex = '10';
                this.gameOverContainer.style.display = 'none'; // Hidden initially
                this.gameOverContainer.style.pointerEvents = 'none'; // Don't block clicks
                this.gameOverContainer.style.textAlign = 'center'; // Center text elements within
                this.gameOverContainer.style.color = 'white'; // Default color, can be changed by _showError
                // this.gameOverContainer.style.textShadow = '2px 2px 4px black'; // Removed for flatter look
                this.gameOverContainer.style.fontFamily = '"Chakra Petch", "Segoe UI", system-ui, sans-serif'; // Cleaner, modern sans-serif
                // Main Status Text (formerly Game Over Text)
                this.gameOverText = document.createElement('div'); // Will be 'gameOverText' internally
                this.gameOverText.innerText = 'STATUS'; // Generic placeholder
                this.gameOverText.style.fontSize = 'clamp(36px, 10vw, 72px)'; // Responsive font size
                this.gameOverText.style.fontWeight = 'bold';
                this.gameOverText.style.marginBottom = '10px'; // Space below main text
                this.gameOverContainer.appendChild(this.gameOverText);
                // Restart Hint Text (may or may not be shown depending on context)
                this.restartHintText = document.createElement('div');
                this.restartHintText.innerText = '(click to restart tracking)';
                this.restartHintText.style.fontSize = 'clamp(16px, 3vw, 24px)';
                this.restartHintText.style.fontWeight = 'normal';
                this.restartHintText.style.opacity = '0.8'; // Slightly faded
                this.gameOverContainer.appendChild(this.restartHintText);
                this.renderDiv.appendChild(this.gameOverContainer);
                // --- Speech Bubble ---
                this.speechBubble = document.createElement('div');
                this.speechBubble.id = 'speech-bubble';
                this.speechBubble.style.position = 'absolute';
                this.speechBubble.style.top = '10px'; // Changed from 20px to 10px
                this.speechBubble.style.left = '50%';
                this.speechBubble.style.transform = 'translateX(-50%)';
                this.speechBubble.style.padding = '15px 25px';
                this.speechBubble.style.backgroundColor = 'rgba(10, 18, 36, 0.72)';
                this.speechBubble.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Solid black border
                this.speechBubble.style.borderRadius = '4px'; // Sharper corners
                this.speechBubble.style.boxShadow = '0 0 22px rgba(0, 229, 255, 0.25)'; // Hard shadow
                this.speechBubble.style.color = '#d8e6f5';
                this.speechBubble.style.fontFamily = '"Chakra Petch", "Segoe UI", system-ui, sans-serif'; // Consistent modern sans-serif
                this.speechBubble.style.fontSize = 'clamp(16px, 3vw, 22px)';
                this.speechBubble.style.maxWidth = '80%';
                this.speechBubble.style.textAlign = 'center';
                this.speechBubble.style.zIndex = '25'; // Above most things but below modal popups if any
                this.speechBubble.style.opacity = '0'; // Hidden initially, fade in
                // Added boxShadow, border, padding, fontSize, top to transition for smooth active state changes
                this.speechBubble.style.transition = 'opacity 0.5s ease-in-out, transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out, border 0.3s ease-in-out, padding 0.3s ease-in-out, font-size 0.3s ease-in-out, top 0.3s ease-in-out';
                this.speechBubble.style.pointerEvents = 'none'; // Not interactive
                this.speechBubble.innerHTML = "..."; // Default text
                this.renderDiv.appendChild(this.speechBubble);
                // Animation buttons container
                this.animationButtonsContainer = document.createElement('div');
                this.animationButtonsContainer.id = 'animation-buttons-container';
                this.animationButtonsContainer.style.position = 'absolute';
                this.animationButtonsContainer.style.bottom = 'auto'; // Remove bottom positioning
                this.animationButtonsContainer.style.top = '10px'; // Position from the top, changed from 20px
                this.animationButtonsContainer.style.left = '10px'; // Position from the left, changed from 20px
                this.animationButtonsContainer.style.transform = 'none'; // Remove centering transform
                this.animationButtonsContainer.style.zIndex = '30'; // Above speech bubble
                this.animationButtonsContainer.style.display = 'flex';
                this.animationButtonsContainer.style.flexDirection = 'column'; // Arrange buttons in a column
                this.animationButtonsContainer.style.gap = '4px'; // Reduced gap for tighter vertical layout
                this.animationButtonsContainer.style.opacity = '0'; // Start fully transparent for fade-in
                this.animationButtonsContainer.style.transition = 'opacity 0.3s ease-in-out'; // Smooth fade transition
                this.animationButtonsContainer.style.display = 'none'; // Initially hidden (will be set to flex by logic)
                this.renderDiv.appendChild(this.animationButtonsContainer);
                // Interaction Mode UI Container
                this.interactionModeContainer = document.createElement('div');
                this.interactionModeContainer.id = 'interaction-mode-container';
                this.interactionModeContainer.style.position = 'absolute';
                this.interactionModeContainer.style.top = '10px'; // Changed from 20px
                this.interactionModeContainer.style.right = '10px'; // Changed from 20px
                this.interactionModeContainer.style.zIndex = '30';
                this.interactionModeContainer.style.display = 'flex';
                this.interactionModeContainer.style.flexDirection = 'column';
                this.interactionModeContainer.style.gap = '4px';
                this.renderDiv.appendChild(this.interactionModeContainer);
                // Create interaction mode buttons
                [
                    'Drag',
                    'Rotate',
                    'Scale',
                    'Animate'
                ].forEach(function(mode) {
                    var button = document.createElement('button');
                    button.innerText = mode;
                    button.id = "interaction-mode-".concat(mode.toLowerCase());
                    button.style.padding = '10px 22px'; // Increased padding
                    button.style.fontSize = '18px'; // Increased font size further
                    button.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Consistent black border
                    button.style.borderRadius = '4px'; // Sharper corners
                    button.style.cursor = 'pointer';
                    button.style.fontWeight = 'bold'; // Always bold
                    button.style.transition = 'background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease'; // Faster transition, added shadow
                    button.style.boxShadow = '0 0 12px rgba(0, 229, 255, 0.22)'; // Default shadow for inactive
                    if (mode !== 'Animate') {
    button.style.display = 'none';
}
                    button.addEventListener('click', function() {
                        return _this._setInteractionMode(mode.toLowerCase());
                    });
                    _this.interactionModeContainer.appendChild(button);
                    _this.interactionModeButtons[mode.toLowerCase()] = button; // Store button reference
                });
                this._updateInteractionModeButtonStyles(); // Apply initial styles
                this._updateInstructionText(); // Set initial instruction text
                this._setupFx(); // Boot screen, camera tint, HUD
                this._setupDragAndDrop(); // Add drag and drop listeners
            }
        },
        {
            key: "_setupThree",
            value: function _setupThree() {
                var _this_interactionModeColors_this_interactionMode;
                var width = this.renderDiv.clientWidth;
                var height = this.renderDiv.clientHeight;
                this.scene = new THREE.Scene();
                // Using OrthographicCamera for a 2D-like overlay effect
                this.camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, 1, 2000); // Increased far plane
                this.camera.position.z = 100; // Position along Z doesn't change scale in Ortho
                this.renderer = new THREE.WebGLRenderer({
                    alpha: true,
                    antialias: true
                });
                this.renderer.setSize(width, height);
                this.renderer.setPixelRatio(window.devicePixelRatio);
                this.renderer.domElement.style.position = 'absolute';
                this.renderer.domElement.style.top = '0';
                this.renderer.domElement.style.left = '0';
                this.renderer.domElement.style.zIndex = '1'; // Canvas on top of video
                this.renderDiv.appendChild(this.renderer.domElement);
                var ambientLight = new THREE.AmbientLight(0xffffff, 1.5); // Increased intensity
                this.scene.add(ambientLight);
                var directionalLight = new THREE.DirectionalLight(0xffffff, 1.8); // Increased intensity
                directionalLight.position.set(0, 0, 100); // Pointing from behind camera
                this.scene.add(directionalLight);
                // Setup hand visualization (palm circles removed, lines will be added later)
                for(var i = 0; i < 2; i++){
                    var lineGroup = new THREE.Group();
                    lineGroup.visible = false;
                    this.scene.add(lineGroup);
                    this.hands.push({
                        landmarks: null,
                        anchorPos: new THREE.Vector3(),
                        lineGroup: lineGroup,
                        isPinching: false,
                        pinchPointScreen: new THREE.Vector2(),
                        isFist: false // True if hand is detected as a fist
                    });
                }
                this.handLineMaterial = new THREE.LineBasicMaterial({
                    color: 0x00e5ff,
                    linewidth: 8,
                    transparent: true,
                    opacity: 0.3,
                    blending: THREE.AdditiveBlending
                });
                this.handLineGlowMaterial = new THREE.LineBasicMaterial({
                    color: 0x00e5ff,
                    transparent: true,
                    opacity: 0.35,
                    blending: THREE.AdditiveBlending
                });
                var initialModeHandColor = ((_this_interactionModeColors_this_interactionMode = this.interactionModeColors[this.interactionMode]) === null || _this_interactionModeColors_this_interactionMode === void 0 ? void 0 : _this_interactionModeColors_this_interactionMode.hand) || new THREE.Color(0x00ccff);
                this.fingertipMaterialHand1 = new THREE.MeshBasicMaterial({
                    color: initialModeHandColor.clone(),
                    side: THREE.DoubleSide,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    opacity: this.fingertipDefaultOpacity
                });
                this.fingertipMaterialHand2 = new THREE.MeshBasicMaterial({
                    color: initialModeHandColor.clone(),
                    side: THREE.DoubleSide,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    opacity: this.fingertipDefaultOpacity
                });
                // Define connections for MediaPipe hand landmarks
                // See: https://developers.google.com/mediapipe/solutions/vision/hand_landmarker#hand_landmarks
                this.handConnections = [
                    // Thumb
                    [
                        0,
                        1
                    ],
                    [
                        1,
                        2
                    ],
                    [
                        2,
                        3
                    ],
                    [
                        3,
                        4
                    ],
                    // Index finger
                    [
                        0,
                        5
                    ],
                    [
                        5,
                        6
                    ],
                    [
                        6,
                        7
                    ],
                    [
                        7,
                        8
                    ],
                    // Middle finger
                    [
                        0,
                        9
                    ],
                    [
                        9,
                        10
                    ],
                    [
                        10,
                        11
                    ],
                    [
                        11,
                        12
                    ],
                    // Ring finger
                    [
                        0,
                        13
                    ],
                    [
                        13,
                        14
                    ],
                    [
                        14,
                        15
                    ],
                    [
                        15,
                        16
                    ],
                    // Pinky
                    [
                        0,
                        17
                    ],
                    [
                        17,
                        18
                    ],
                    [
                        18,
                        19
                    ],
                    [
                        19,
                        20
                    ],
                    // Palm
                    [
                        5,
                        9
                    ],
                    [
                        9,
                        13
                    ],
                    [
                        13,
                        17
                    ] // Connect base of fingers
                ];
            }
        },
        {
            key: "_loadAssets",
            value: function _loadAssets() {
                var _this = this;
                return _async_to_generator(function() {
                    var gltfLoader, error;
                    return _ts_generator(this, function(_state) {
                        switch(_state.label){
                            case 0:
                                console.log("Loading assets...");
                                gltfLoader = new GLTFLoader(); // Changed from FBXLoader
                                _state.label = 1;
                            case 1:
                                _state.trys.push([
                                    1,
                                    3,
                                    ,
                                    4
                                ]);
                                return [
                                    4,
                                    new Promise(function(resolve, reject) {
                                        gltfLoader.load('assets/Stan.gltf', function(gltf) {
                                            _this.pandaModel = gltf.scene; // GLTFLoader returns an object with a 'scene' property
                                            _this.animationMixer = new THREE.AnimationMixer(_this.pandaModel);
                                            _this.animationClips = gltf.animations;
                                            if (_this.animationClips && _this.animationClips.length) {
                                                _this.animationClips.forEach(function(clip, index) {
                                                    var action = _this.animationMixer.clipAction(clip);
                                                    var actionName = clip.name || "Animation ".concat(index + 1);
                                                    _this.animationActions[actionName] = action;
                                                    // Create a button for this animation
                                                    var button = document.createElement('button');
                                                    button.innerText = actionName;
                                                    button.style.padding = '5px 10px'; // Adjusted padding
                                                    button.style.fontSize = '13px'; // Consistent font size
                                                    button.style.backgroundColor = 'rgba(10, 18, 36, 0.62)';
                                                    button.style.color = '#d8e6f5';
                                                    button.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Black border
                                                    button.style.borderRadius = '4px'; // Sharper corners
                                                    button.style.cursor = 'pointer';
                                                    button.style.transition = 'background-color 0.2s ease, box-shadow 0.2s ease';
                                                    button.style.boxShadow = '0 0 12px rgba(0, 229, 255, 0.22)'; // Default shadow
                                                    button.addEventListener('click', function() {
                                                        return _this._playAnimation(actionName);
                                                    });
                                                    _this.animationButtonsContainer.appendChild(button);
                                                    console.log("Loaded animation and created button for: ".concat(actionName));
                                                });
                                                // Play the first animation by default
                                                // Try to find and play an "idle" animation by default
                                                var defaultActionName = Object.keys(_this.animationActions)[0]; // Fallback to the first animation
                                                var idleActionKey = Object.keys(_this.animationActions).find(function(name) {
                                                    return name.toLowerCase().includes('idle');
                                                });
                                                if (idleActionKey) {
                                                    defaultActionName = idleActionKey;
                                                    console.log("Found idle animation: ".concat(defaultActionName));
                                                } else if (defaultActionName) {
                                                    console.log("No specific idle animation found, defaulting to first animation: ".concat(defaultActionName));
                                                }
                                                if (defaultActionName && _this.animationActions[defaultActionName]) {
                                                    _this.currentAction = _this.animationActions[defaultActionName];
                                                    _this.currentAction.play();
                                                    console.log("Playing default animation: ".concat(defaultActionName));
                                                    _this._updateButtonStyles(defaultActionName);
                                                } else {
                                                    console.log("No animations found or default animation could not be played.");
                                                }
                                            } else {
                                                console.log("Stan model has no embedded animations.");
                                            }
                                            // Scale and position the model
                                            // These values might need adjustment based on the model's original size and pivot
                                            var scale = 80; // This scale might need adjustment for Stan model
                                            _this.pandaModel.scale.set(scale, scale, scale);
                                            // Position the model: X=center, Y=roughly bottom, Z=in front of hands
                                            var sceneHeight = _this.renderDiv.clientHeight;
                                            _this.pandaModel.position.set(0, sceneHeight * -0.45, -1000); // Updated Z to -1000
                                            _this.scene.add(_this.pandaModel);
                                            _this._applyHologram(_this.pandaModel);
                                            _this._prepareExplode(_this.pandaModel); // NEW: store each sub-mesh's origin + outward direction
                                            console.log("Stan GLTF model loaded and added to scene.");
                                            resolve();
                                        }, undefined, function(error) {
                                            console.error('An error occurred while loading the Stan GLTF model:', error); // Updated log
                                            reject(error);
                                        });
                                    })
                                ];
                            case 2:
                                _state.sent();
                                console.log("All specified assets loaded.");
                                return [
                                    3,
                                    4
                                ];
                            case 3:
                                error = _state.sent();
                                console.error("Error loading assets:", error);
                                _this._showError("Failed to load 3D model.");
                                throw error; // Stop initialization
                            case 4:
                                return [
                                    2
                                ];
                        }
                    });
                })();
            }
        },
        {
            key: "_setupHandTracking",
            value: function _setupHandTracking() {
                var _this = this;
                return _async_to_generator(function() {
                    var vision, stream, error;
                    return _ts_generator(this, function(_state) {
                        switch(_state.label){
                            case 0:
                                _state.trys.push([
                                    0,
                                    4,
                                    ,
                                    5
                                ]);
                                console.log("Setting up Hand Tracking...");
                                return [
                                    4,
                                    FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm')
                                ];
                            case 1:
                                vision = _state.sent();
                                return [
                                    4,
                                    HandLandmarker.createFromOptions(vision, {
                                        baseOptions: {
                                            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                                            delegate: 'GPU'
                                        },
                                        numHands: 2,
                                        minHandDetectionConfidence: 0.7, // stricter: fewer false 'hands' on shoulders / clothes
                                        minHandPresenceConfidence: 0.6,
                                        minTrackingConfidence: 0.6,
                                        runningMode: 'VIDEO'
                                    })
                                ];
                            case 2:
                                _this.handLandmarker = _state.sent();
                                console.log("HandLandmarker created.");
                                console.log("Requesting webcam access...");
                                return [
                                    4,
                                    navigator.mediaDevices.getUserMedia({
                                        video: {
                                            facingMode: 'user',
                                            width: { ideal: 1280 },
                                            height: { ideal: 720 },
                                            frameRate: { ideal: 60 } // 720p at up to 60 fps: faster, lower-latency tracking than 1080p
                                        },
                                        audio: false
                                    })
                                ];
                            case 3:
                                stream = _state.sent();
                                _this.videoElement.srcObject = stream;
                                console.log("Webcam stream obtained.");
                                // Wait for video metadata to load to ensure dimensions are available
                                return [
                                    2,
                                    new Promise(function(resolve) {
                                        _this.videoElement.onloadedmetadata = function() {
                                            console.log("Webcam metadata loaded.");
                                            // Adjust video size slightly after metadata is loaded if needed, but CSS handles most
                                            _this.videoElement.style.width = _this.renderDiv.clientWidth + 'px';
                                            _this.videoElement.style.height = _this.renderDiv.clientHeight + 'px';
                                            resolve();
                                        };
                                    })
                                ];
                            case 4:
                                error = _state.sent();
                                console.error('Error setting up Hand Tracking or Webcam:', error);
                                _this._showError("Webcam/Hand Tracking Error: ".concat(error.message, ". Please allow camera access."));
                                throw error; // Re-throw to stop initialization
                            case 5:
                                return [
                                    2
                                ];
                        }
                    });
                })();
            }
        },
        {
       key: "_updateHands",
            value: function _updateHands() {
                var _this = this;
                if (!this.handLandmarker || !this.videoElement.srcObject || this.videoElement.readyState < 2 || this.videoElement.videoWidth === 0) return;
                var videoTime = this.videoElement.currentTime;
                if (videoTime > this.lastVideoTime) {
                    this.lastVideoTime = videoTime;
                    try {
                        var results = this.handLandmarker.detectForVideo(this.videoElement, performance.now());
                        var videoParams = this._getVisibleVideoParameters();
                        if (!videoParams) return;
                        var canvasWidth = this.renderDiv.clientWidth;
                        var canvasHeight = this.renderDiv.clientHeight;

                        // ===== NEW: keep only real hands, in stable slots (no shoulders, no flicker, no hand swapping) =====
                        var assigned = this._assignHands(results);

                        // STEP 1: Process landmarks & detect Pinch / Fist for each hand
                        for (var i = 0; i < this.hands.length; i++) {
                            var hand = this.hands[i];
                            hand.prevIsPinching = hand.isPinching;
                            hand.prevIsFist = hand.isFist;

                            if (assigned[i]) {
                                var currentRawLandmarks = assigned[i].lm;
                                hand.center = assigned[i].center;
                                // Fresh start (no smoothing streak) when a hand appears
                                if (!this.lastLandmarkPositions[i] || this.lastLandmarkPositions[i].length !== currentRawLandmarks.length || !hand.landmarks) {
                                    this.lastLandmarkPositions[i] = currentRawLandmarks.map(function(lm) {
                                        return _object_spread({}, lm);
                                    });
                                }
                                hand.missFrames = 0;
                                var smoothedLandmarks = currentRawLandmarks.map(function(lm, lmIndex) {
                                    var prevLm = _this.lastLandmarkPositions[i][lmIndex];
                                    // Adaptive smoothing: heavy when the hand is still (kills jitter), almost none when moving fast (no lag)
                                    var speed = Math.hypot(lm.x - prevLm.x, lm.y - prevLm.y);
                                    var a = Math.min(1, _this.smoothingFactor + speed * 24);
                                    return {
                                        x: a * lm.x + (1 - a) * prevLm.x,
                                        y: a * lm.y + (1 - a) * prevLm.y,
                                        z: a * lm.z + (1 - a) * prevLm.z
                                    };
                                });
                                this.lastLandmarkPositions[i] = smoothedLandmarks.map(function(lm) {
                                    return _object_spread({}, lm);
                                });
                                hand.landmarks = smoothedLandmarks;

                                var palm = smoothedLandmarks[9]; // MIDDLE_FINGER_MCP
                                var lmOriginalX = palm.x * videoParams.videoNaturalWidth;
                                var lmOriginalY = palm.y * videoParams.videoNaturalHeight;
                                var normX_visible = (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth;
                                var normY_visible = (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight;
                                var handX = (1 - normX_visible) * canvasWidth - canvasWidth / 2;
                                var handY = (1 - normY_visible) * canvasHeight - canvasHeight / 2;
                                hand.anchorPos.set(handX, handY, 1);

                                var convertToScreenSpace = function(lm) {
                                    var originalX = lm.x * videoParams.videoNaturalWidth;
                                    var originalY = lm.y * videoParams.videoNaturalHeight;
                                    var nX = (originalX - videoParams.offsetX) / videoParams.visibleWidth;
                                    var nY = (originalY - videoParams.offsetY) / videoParams.visibleHeight;
                                    return {
                                        x: (1 - nX) * canvasWidth - canvasWidth / 2,
                                        y: (1 - nY) * canvasHeight - canvasHeight / 2
                                    };
                                };

                                // Fist detection logic (check if fingers are curled into palm)
                                var isTipNearMCP = function(tipLandmark, mcpLandmark, threshold) {
                                    var thresh = threshold !== void 0 ? threshold : 0.11;
                                    if (!tipLandmark || !mcpLandmark) return false;
                                    var dx = tipLandmark.x - mcpLandmark.x;
                                    var dy = tipLandmark.y - mcpLandmark.y;
                                    return Math.sqrt(dx * dx + dy * dy) < thresh;
                                };

                                var wristLm = smoothedLandmarks[0];
                                var indexFingerTip = smoothedLandmarks[8];
                                var indexFingerMcp = smoothedLandmarks[5];
                                var middleFingerTip = smoothedLandmarks[12];
                                var middleFingerMcp = smoothedLandmarks[9];
                                var ringFingerTip = smoothedLandmarks[16];
                                var ringFingerMcp = smoothedLandmarks[13];
                                var pinkyTip = smoothedLandmarks[20];
                                var pinkyMcp = smoothedLandmarks[17];

                                var curledFingers = 0;
                                if (isTipNearMCP(indexFingerTip, indexFingerMcp, 0.11) || isTipNearMCP(indexFingerTip, wristLm, 0.18)) curledFingers++;
                                if (isTipNearMCP(middleFingerTip, middleFingerMcp, 0.11) || isTipNearMCP(middleFingerTip, wristLm, 0.18)) curledFingers++;
                                if (isTipNearMCP(ringFingerTip, ringFingerMcp, 0.11) || isTipNearMCP(ringFingerTip, wristLm, 0.18)) curledFingers++;
                                if (isTipNearMCP(pinkyTip, pinkyMcp, 0.11) || isTipNearMCP(pinkyTip, wristLm, 0.18)) curledFingers++;

                                // Pinch detection logic (Thumb + Index)
                                var thumbTipLm = smoothedLandmarks[4];
                                var rawPinch = false;
                                if (thumbTipLm && indexFingerTip) {
                                    var thumbTipScreen = convertToScreenSpace(thumbTipLm);
                                    var indexTipScreen = convertToScreenSpace(indexFingerTip);
                                    var distanceX = thumbTipScreen.x - indexTipScreen.x;
                                    var distanceY = thumbTipScreen.y - indexTipScreen.y;
                                    var pinchDistance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);
                                    // Threshold scales with hand size (works near and far) and has hysteresis:
                                    // easy to start a pinch, hard to drop it by accident
                                    var midMcpScreen = convertToScreenSpace(smoothedLandmarks[9]);
                                    var wristScreen = convertToScreenSpace(smoothedLandmarks[0]);
                                    var handSizePx = Math.max(60, Math.hypot(midMcpScreen.x - wristScreen.x, midMcpScreen.y - wristScreen.y));
                                    var pinchLimit = hand.prevIsPinching ? handSizePx * 0.5 : handSizePx * 0.32;
                                    if (pinchDistance < pinchLimit) {
                                        rawPinch = true;
                                        hand.pinchPointScreen.set((thumbTipScreen.x + indexTipScreen.x) / 2, (thumbTipScreen.y + indexTipScreen.y) / 2);
                                    }
                                }

                                // Distinguish Fist (all 4 fingers curled) vs Pinch (Thumb + Index together, other fingers not all curled into a tight fist)
                                if (curledFingers >= 4) {
                                    hand.isFist = true;
                                    hand.isPinching = false;
                                } else if (rawPinch) {
                                    hand.isPinching = true;
                                    hand.isFist = false;
                                } else if (curledFingers >= 3 && !rawPinch) {
                                    hand.isFist = true;
                                    hand.isPinching = false;
                                } else {
                                    // Open palm / neutral
                                    hand.isPinching = false;
                                    hand.isFist = false;
                                }
                            } else if (hand.landmarks && (hand.missFrames = (hand.missFrames || 0) + 1) <= 6) {
                                // Brief detection dropout: keep the previous hand pose so a drag doesn't break
                            } else {
                                hand.landmarks = null;
                                hand.isPinching = false;
                                hand.isFist = false;
                                if (hand.lineGroup) hand.lineGroup.visible = false;
                            }
                        }

                        // STEP 2: Automatic Gesture Mode Selection & Action Execution
                        var hand0 = this.hands[0];
                        var hand1 = this.hands[1];
                        var h0Visible = Boolean(hand0 && hand0.landmarks);
                        var h1Visible = Boolean(hand1 && hand1.landmarks);

                        // Require 4 consecutive frames of the same gesture before switching (prevents flickering)
var isPointingHand = function(h) {
                            if (!h || !h.landmarks) return false;
                            var lm = h.landmarks;
                            var wrist = lm[0];
                            var dist = function(a, b) {
                                return Math.hypot(a.x - b.x, a.y - b.y);
                            };
                            var indexExtended = dist(lm[8], wrist) > dist(lm[6], wrist) * 1.1;
                            var middleBent = dist(lm[12], wrist) < dist(lm[8], wrist) * 0.85;
                            return indexExtended && middleBent;
                        };

                        var h0Pointing = h0Visible && isPointingHand(hand0);
                        var h1Pointing = h1Visible && isPointingHand(hand1);

                        // Open palm: all four fingers extended, not pinching
                        var isOpenPalmHand = function(h) {
                            if (!h || !h.landmarks || h.isPinching) return false;
                            var lm = h.landmarks;
                            var wrist = lm[0];
                            var d = function(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
                            var pairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
                            for (var q = 0; q < pairs.length; q++) {
                                if (!(d(lm[pairs[q][0]], wrist) > d(lm[pairs[q][1]], wrist) * 1.1)) return false;
                            }
                            return true;
                        };
                        var h0Palm = h0Visible && !h0Pointing && isOpenPalmHand(hand0);
                        var h1Palm = h1Visible && !h1Pointing && isOpenPalmHand(hand1);
                        this.palmHoldFrames = (h0Palm || h1Palm) ? this.palmHoldFrames + 1 : 0;
                        // Palm must be held for 3 frames before rotation starts
                        var palmHandIndex = (this.palmHoldFrames >= 3 && this.enabledModes.rotate) ? (h0Palm ? 0 : 1) : -1;

                        // ===== NEW: two open palms (not pinching) = exploded view gesture =====
                        this.bothPalmFrames = (h0Palm && h1Palm) ? this.bothPalmFrames + 1 : 0;
                        var bothPalms = this.bothPalmFrames >= 5 && this.explodeParts.length > 1 && this.enabledModes.explode;
                        if (!bothPalms) this.explodeGestureStartGap = null;
                        // ===== END NEW =====

                        // Thumbs up (+1) / thumbs down (-1): four fingers curled, thumb extended and pointing up or down
                        var thumbDirectionOf = function(h) {
                            if (!h || !h.landmarks || h.isPinching) return 0;
                            var lm = h.landmarks;
                            var wrist = lm[0];
                            var d = function(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
                            var pairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
                            for (var q = 0; q < pairs.length; q++) {
                                if (d(lm[pairs[q][0]], wrist) > d(lm[pairs[q][1]], wrist) * 1.05) return 0;
                            }
                            var dx = lm[4].x - lm[2].x;
                            var dy = lm[4].y - lm[2].y;
                            if (Math.hypot(dx, dy) < 0.07 || Math.abs(dy) < Math.abs(dx) * 1.2) return 0;
                            return dy < 0 ? 1 : -1;
                        };
                        var rawThumbDir = (h0Visible ? thumbDirectionOf(hand0) : 0) || (h1Visible ? thumbDirectionOf(hand1) : 0);
                        if (rawThumbDir !== 0 && rawThumbDir === this.lastThumbDir) {
                            this.thumbHoldFrames++;
                        } else {
                            this.thumbHoldFrames = rawThumbDir !== 0 ? 1 : 0;
                        }
                        this.lastThumbDir = rawThumbDir;
                        // Thumb must be held for 4 frames (prevents accidental resizing)
                        var thumbDir = (this.thumbHoldFrames >= 3 && this.enabledModes.scale) ? rawThumbDir : 0;

                        var h0Pinch = h0Visible && hand0.isPinching;
                        var h1Pinch = h1Visible && hand1.isPinching;
                        var rawGesture = 'none';
                        if (h0Visible && h1Visible && hand0.isPinching && hand1.isPinching) {
                            rawGesture = 'scale';
                        } else if (h0Pinch || h1Pinch) {
                            rawGesture = 'drag';
                        }

                        if (rawGesture === this.lastRawGesture) {
                            this.gestureHoldFrames = (this.gestureHoldFrames || 0) + 1;
                        } else {
                            this.lastRawGesture = rawGesture;
                            this.gestureHoldFrames = 1;
                        }
                        if (this.gestureHoldFrames >= 2 || rawGesture === 'none') {
                            this.confirmedGesture = rawGesture;
                        }

                        var bothHandsPinching = (this.confirmedGesture === 'scale') && this.enabledModes.scale;
                        var pointHandIndex = (this.confirmedGesture === 'drag' && this.enabledModes.drag) ? (h0Pinch ? 0 : 1) : -1;
                        var singlePinchHandIndex = (h0Visible && hand0.isPinching) ? 0 : ((h1Visible && hand1.isPinching) ? 1 : -1);

                        this.isRotatingModel = false;
                        this.isExploding = false; // NEW                       
                 
                        // CASE 0: ANIMATE MODE LOCK (ONLY PINCH SCROLL WORKS)
                        if (this.interactionMode === 'animate') {
                            this.grabbingHandIndex = -1;
                            this.pickedUpModel = null;
                            this.rotateLastHandX = null;
                            this.rotateLastHandY = null;
                            this.scaleInitialPinchDistance = null;
                            this.scaleInitialModelScale = null;

                            if (singlePinchHandIndex !== -1) {
                                var animHand = this.hands[singlePinchHandIndex];
                                if (!animHand.prevIsPinching || this.animationControlHandIndex === -1) {
                                    this.animationControlHandIndex = singlePinchHandIndex;
                                    this.animationControlInitialPinchY = animHand.pinchPointScreen.y;
                                } else if (this.animationControlHandIndex === singlePinchHandIndex && this.animationControlInitialPinchY !== null) {
                                    var deltaY = animHand.pinchPointScreen.y - this.animationControlInitialPinchY;
                                    if (Math.abs(deltaY) > (this.animationScrollThreshold || 40)) {
                                        var animationNames = Object.keys(this.animationActions);
                                        if (animationNames.length > 0) {
                                            var currentIndex = -1;
                                            if (this.currentAction) {
                                                for (var j = 0; j < animationNames.length; j++) {
                                                    if (this.animationActions[animationNames[j]] === this.currentAction) {
                                                        currentIndex = j;
                                                        break;
                                                    }
                                                }
                                            }
                                            var nextIndex = deltaY > 0
                                                ? (currentIndex + 1) % animationNames.length
                                                : (currentIndex - 1 + animationNames.length) % animationNames.length;
                                            if (nextIndex !== currentIndex) {
                                                this._playAnimation(animationNames[nextIndex]);
                                            }
                                        }
                                        this.animationControlInitialPinchY = animHand.pinchPointScreen.y;
                                    }
                                }
                                this.audioManager.playInteractionClickSound();
                            } else {
                                this.animationControlHandIndex = -1;
                                this.animationControlInitialPinchY = null;
                            }
                          }

                        // CASE 1: TWO-HAND PINCH -> SCALE

                       else if (bothHandsPinching && this.pandaModel) {
                            if (this.interactionMode !== 'scale') {
                                this.interactionMode = 'scale';
                                this.rotateLastHandX = null;
                                this.rotateLastHandY = null;
                                if (this._updateInstructionText) this._updateInstructionText();
                            }
                            var dist = hand0.pinchPointScreen.distanceTo(hand1.pinchPointScreen);
                            if (this.scaleInitialPinchDistance === null || this.scaleInitialModelScale === null) {
                                this.scaleInitialPinchDistance = dist;
                                this.scaleInitialModelScale = this.pandaModel.scale.clone();
                                this.grabbingHandIndex = 0;
                                this.pickedUpModel = this.pandaModel;
                            } else {
                                // Model size follows the distance between your hands 1:1
                                var ratio = dist / Math.max(20, this.scaleInitialPinchDistance);
                                var newScaleValue = this.scaleInitialModelScale.x * ratio;
                                this.scaleTarget = Math.max(10, Math.min(300, newScaleValue));
                            }
                            this.audioManager.playInteractionClickSound();
                        }
                        // CASE 1B: THUMBS UP -> GROW, THUMBS DOWN -> SHRINK
                        else if (thumbDir !== 0 && this.pandaModel) {
                            if (this.interactionMode !== 'scale') {
                                this.interactionMode = 'scale';
                                if (this._updateInstructionText) this._updateInstructionText();
                            }
                            this.isModelTouched = false;
                            this.grabbingHandIndex = -1;
                            this.pickedUpModel = null;
                            this.rotateLastHandX = null;
                            this.rotateLastHandY = null;
                            this.scaleInitialPinchDistance = null;
                            this.scaleInitialModelScale = null;
                            var currentSize = (this.scaleTarget !== null) ? this.scaleTarget : this.pandaModel.scale.x;
                            var newSize = currentSize * (thumbDir > 0 ? 1 + this.thumbScaleRate : 1 - this.thumbScaleRate);
                            this.scaleTarget = Math.max(10, Math.min(300, newSize));
                            this.audioManager.playInteractionClickSound();
                        }
                        // ===== NEW: CASE 1C: TWO OPEN PALMS APART / TOGETHER -> EXPLODE / ASSEMBLE =====
                        // Takes priority over single-palm rotation, never fires for a two-hand pinch (palms exclude pinching)
                        else if (bothPalms && this.pandaModel) {
                            this.isExploding = true;
                            this.pullPart = null; this.infoPart = null;
                            // Hands are busy exploding: let go of drag / rotate / scale
                            this.isModelTouched = false;
                            this.grabbingHandIndex = -1;
                            this.pickedUpModel = null;
                            this.dragTarget = null;
                            this.rotateLastHandX = null;
                            this.rotateLastHandY = null;
                            this.scaleInitialPinchDistance = null;
                            this.scaleInitialModelScale = null;
                            if (this.interactionMode !== 'explode') {
                                this.interactionMode = 'explode';
                                if (this._updateInstructionText) this._updateInstructionText();
                            }
                            var palmGap = Math.abs(hand0.anchorPos.x - hand1.anchorPos.x); // horizontal distance between palms
                            var viewWidthPx = this.renderDiv.clientWidth || window.innerWidth;
                            if (this.explodeGestureStartGap === null) {
                                this.explodeGestureStartGap = palmGap;
                                this.explodeGestureStartFactor = this.explodeTarget;
                            } else {
                                // Spreading your hands by ~45% of the screen width = full explode (0..1)
                                var f = this.explodeGestureStartFactor + (palmGap - this.explodeGestureStartGap) / (viewWidthPx * 0.45);
                                this.explodeTarget = Math.max(0, Math.min(1, f));
                            }
                        }
                        // ===== END NEW =====
                        // CASE 2: OPEN PALM -> ROTATE (SMOOTHED, WORLD-AXIS)
                        else if (palmHandIndex !== -1 && this.pandaModel) {
                            this.isRotatingModel = true;
                            this.scaleInitialPinchDistance = null;
                            this.scaleInitialModelScale = null;
                            var fistHand = this.hands[palmHandIndex];

                            if (this.interactionMode !== 'rotate' || this.grabbingHandIndex !== palmHandIndex || this.rotateLastHandX === null) {
                                this.interactionMode = 'rotate';
                                this.grabbingHandIndex = palmHandIndex;
                                this.pickedUpModel = this.pandaModel;
                                this.rotateLastHandX = fistHand.anchorPos.x;
                                this.rotateLastHandY = fistHand.anchorPos.y;
                                this.rotVelX = 0;
                                this.rotVelY = 0;
                                if (this._updateInstructionText) this._updateInstructionText();
                            } else if (this.rotateLastHandX !== null && this.rotateLastHandY !== null) {
                                var currentHandX = fistHand.anchorPos.x;
                                var currentHandY = fistHand.anchorPos.y;
                                var deltaX = currentHandX - this.rotateLastHandX;
                                var deltaY = currentHandY - this.rotateLastHandY;

                                // Queue the rotation; _applySmoothMotion eases it in every render frame
                                var rotSpeed = this.rotateSensitivity || 0.014;
                                if (Math.abs(deltaX) > 0.8) this.rotPendingYaw += deltaX * rotSpeed;
                                if (Math.abs(deltaY) > 0.8) this.rotPendingPitch += -deltaY * rotSpeed;

                                this.rotateLastHandX = currentHandX;
                                this.rotateLastHandY = currentHandY;
                            }
                            this.audioManager.playInteractionClickSound();
                        }
                        // CASE 3: SINGLE-HAND PINCH -> GRAB & DRAG
                     else if (pointHandIndex !== -1 && this.pandaModel) {
                         this.scaleInitialPinchDistance = null;
                         this.scaleInitialModelScale = null;
                         this.rotateLastHandX = null;
                         this.rotateLastHandY = null;

                         var pointHand = this.hands[pointHandIndex];
                         // Pinch point in scene coordinates (same mapping as the drawn hand, so the model sits under your fingers)
                         var pinchX = pointHand.pinchPointScreen.x;
                         var pinchY = pointHand.pinchPointScreen.y;

                         // Grab: pinch anywhere near or on the model
                         if ((!this.isModelTouched || this.grabbingHandIndex !== pointHandIndex) && !this._tryGrabPart(pinchX, pinchY, pointHandIndex)) {
                             var box = new THREE.Box3().setFromObject(this.pandaModel);
                             var bc = new THREE.Vector3();
                             box.getCenter(bc);
                             var pad = 70;
                             var insideBox = pinchX > box.min.x - pad && pinchX < box.max.x + pad && pinchY > box.min.y - pad && pinchY < box.max.y + pad;
                             var nearCenter = Math.hypot(pinchX - bc.x, pinchY - bc.y) < 250;
                             if (insideBox || nearCenter) {
                                 this.isModelTouched = true;
                                 this.interactionMode = 'drag';
                                 this.grabbingHandIndex = pointHandIndex;
                                 this.pickedUpModel = this.pandaModel;
                                 // Remember where on the model you grabbed so it doesn't jump
                                 this.dragOffset.set(this.pandaModel.position.x - pinchX, this.pandaModel.position.y - pinchY, 0);
                                 this.audioManager.playInteractionClickSound();
                                 if (this.instructionTextElement) {
                                     this.instructionTextElement.innerText = "Model grabbed. Move your hand to drag it";
                                 }
                             } else if (this.instructionTextElement) {
                                 this.instructionTextElement.innerText = "Pinch near the model to grab it";
                             }
                         }

                         // While grabbed, set the target; _applySmoothMotion moves the model toward it every render frame
                         if (this.isModelTouched && this.pickedUpModel && this.grabbingHandIndex === pointHandIndex) {
                             this.dragTarget = new THREE.Vector3(pinchX + this.dragOffset.x, pinchY + this.dragOffset.y, this.pickedUpModel.position.z);
                         } else if (this.pullPart && this.grabbingHandIndex === pointHandIndex) {
                             this._updatePartPull(pinchX, pinchY); // NEW: pulling an exploded part out
                         }
                     }
                        // CASE 4: NO GESTURE (fist, relaxed hand, nothing) -> RELEASE
                        else {
                            this.isModelTouched = false;
                            this.pullPart = null; // NEW
                            this.infoPart = null; // NEW
                            this.dragTarget = null;
                            this.grabbingHandIndex = -1;
                            this.pickedUpModel = null;
                            this.rotateLastHandX = null;
                            this.rotateLastHandY = null;
                            this.scaleInitialPinchDistance = null;
                            this.scaleInitialModelScale = null;
                        }

                        // STEP 3: Draw hand lines on screen
                        for (var k = 0; k < this.hands.length; k++) {
                            if (this.hands[k].landmarks) {
                                this._updateHandLines(k, this.hands[k].landmarks, videoParams, canvasWidth, canvasHeight);
                            }
                        }
                        this._detectTwistAndClap(); // NEW
                    } catch (error) {
                        console.error("Error during hand detection:", error);
                    }
                }
            }
        },
        {
            key: "_getModelScreenBoundingBox",
            value: function _getModelScreenBoundingBox() {
                var _this = this;
                if (!this.pandaModel || !this.camera || !this.renderer) {
                    return null;
                }
                // Ensure the model's world matrix is up to date
                this.pandaModel.updateMatrixWorld(true);
                var box = new THREE.Box3().setFromObject(this.pandaModel);
                if (box.isEmpty()) {
                    return null; // Model might not be loaded or has no geometry
                }
                var corners = [
                    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
                    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
                    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
                    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
                    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
                    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
                    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
                    new THREE.Vector3(box.max.x, box.max.y, box.max.z)
                ];
                var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                var canvasWidth = this.renderDiv.clientWidth;
                var canvasHeight = this.renderDiv.clientHeight;
                corners.forEach(function(corner) {
                    // Apply model's world transformation to the local bounding box corners
                    corner.applyMatrix4(_this.pandaModel.matrixWorld);
                    // Project to Normalized Device Coordinates (NDC)
                    corner.project(_this.camera);
                    // Convert NDC to screen coordinates (origin at center of screen)
                    // This matches the coordinate system of pinchPointScreen
                    var screenX = corner.x * (canvasWidth / 2);
                    var screenY = corner.y * (canvasHeight / 2); // In Three.js NDC, +Y is up
                    minX = Math.min(minX, screenX);
                    maxX = Math.max(maxX, screenX);
                    minY = Math.min(minY, screenY);
                    maxY = Math.max(maxY, screenY);
                });
                if (minX === Infinity) return null; // All points were behind camera or some other issue
                return {
                    minX: minX,
                    minY: minY,
                    maxX: maxX,
                    maxY: maxY
                };
            }
        },
        {
            key: "_getVisibleVideoParameters",
            value: function _getVisibleVideoParameters() {
                if (!this.videoElement || this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) {
                    return null;
                }
                var vNatW = this.videoElement.videoWidth;
                var vNatH = this.videoElement.videoHeight;
                var rW = this.renderDiv.clientWidth;
                var rH = this.renderDiv.clientHeight;
                if (vNatW === 0 || vNatH === 0 || rW === 0 || rH === 0) return null;
                var videoAR = vNatW / vNatH;
                var renderDivAR = rW / rH;
                var finalVideoPixelX, finalVideoPixelY;
                var visibleVideoPixelWidth, visibleVideoPixelHeight;
                if (videoAR > renderDivAR) {
                    // Video is wider than renderDiv, scaled to fit renderDiv height, cropped horizontally.
                    var scale = rH / vNatH; // Scale factor based on height.
                    var scaledVideoWidth = vNatW * scale; // Width of video if scaled to fit renderDiv height.
                    // Total original video pixels cropped horizontally (from both sides combined).
                    var totalCroppedPixelsX = (scaledVideoWidth - rW) / scale;
                    finalVideoPixelX = totalCroppedPixelsX / 2; // Pixels cropped from the left of original video.
                    finalVideoPixelY = 0; // No vertical cropping.
                    visibleVideoPixelWidth = vNatW - totalCroppedPixelsX; // Width of the visible part in original video pixels.
                    visibleVideoPixelHeight = vNatH; // Full height is visible.
                } else {
                    // Video is taller than renderDiv (or same AR), scaled to fit renderDiv width, cropped vertically.
                    var scale1 = rW / vNatW; // Scale factor based on width.
                    var scaledVideoHeight = vNatH * scale1; // Height of video if scaled to fit renderDiv width.
                    // Total original video pixels cropped vertically (from top and bottom combined).
                    var totalCroppedPixelsY = (scaledVideoHeight - rH) / scale1;
                    finalVideoPixelX = 0; // No horizontal cropping.
                    finalVideoPixelY = totalCroppedPixelsY / 2; // Pixels cropped from the top of original video.
                    visibleVideoPixelWidth = vNatW; // Full width is visible.
                    visibleVideoPixelHeight = vNatH - totalCroppedPixelsY; // Height of the visible part in original video pixels.
                }
                // Safety check for degenerate cases (e.g., extreme aspect ratios leading to zero visible dimension)
                if (visibleVideoPixelWidth <= 0 || visibleVideoPixelHeight <= 0) {
                    // Fallback or log error, this shouldn't happen in normal scenarios
                    console.warn("Calculated visible video dimension is zero or negative.", {
                        visibleVideoPixelWidth: visibleVideoPixelWidth,
                        visibleVideoPixelHeight: visibleVideoPixelHeight
                    });
                    return {
                        offsetX: 0,
                        offsetY: 0,
                        visibleWidth: vNatW,
                        visibleHeight: vNatH,
                        videoNaturalWidth: vNatW,
                        videoNaturalHeight: vNatH
                    };
                }
                return {
                    offsetX: finalVideoPixelX,
                    offsetY: finalVideoPixelY,
                    visibleWidth: visibleVideoPixelWidth,
                    visibleHeight: visibleVideoPixelHeight,
                    videoNaturalWidth: vNatW,
                    videoNaturalHeight: vNatH
                };
            }
        },
        {
            // _updateGhosts method removed.
            key: "_showStatusScreen",
            value: function _showStatusScreen(message) {
                var color = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'white', showRestartHint = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
                this.gameOverContainer.style.display = 'block';
                this.gameOverText.innerText = message;
                this.gameOverText.style.color = color;
                this.restartHintText.style.display = showRestartHint ? 'block' : 'none';
            // No spawning to stop for template
            }
        },
        {
            key: "_showError",
            value: function _showError(message) {
                this.gameOverContainer.style.display = 'block';
                this.gameOverText.innerText = "ERROR: ".concat(message);
                this._hideBoot();
                this.gameOverText.style.color = 'orange';
                this.restartHintText.style.display = 'true'; // Show restart hint on error
                this.gameState = 'error';
                // No spawning to stop
                this.hands.forEach(function(hand) {
                    if (hand.lineGroup) hand.lineGroup.visible = false;
                });
            }
        },
        {
            key: "_restartGame",
            value: function _restartGame() {
                console.log("Restarting tracking...");
                this.gameOverContainer.style.display = 'none';
                this.hands.forEach(function(hand) {
                    if (hand.lineGroup) {
                        hand.lineGroup.visible = false;
                    }
                });
                // Ghost removal removed
                // Score reset removed
                // Visibility of game elements removed
                this.gameState = 'tracking'; // Changed from 'playing'
                this.lastVideoTime = -1;
                this.clock.start();
            // Removed _startSpawning()
            }
        },
        {
            // _updateScoreDisplay method removed.
            key: "_onResize",
            value: function _onResize() {
                var width = this.renderDiv.clientWidth;
                var height = this.renderDiv.clientHeight;
                // Update camera perspective
                this.camera.left = width / -2;
                this.camera.right = width / 2;
                this.camera.top = height / 2;
                this.camera.bottom = height / -2;
                this.camera.updateProjectionMatrix();
                // Update renderer size
                this.renderer.setSize(width, height);
                // Update video element size
                this.videoElement.style.width = width + 'px';
                this.videoElement.style.height = height + 'px';
            // Watermelon, Chad, GroundLine updates removed.
            }
        },
        {
            key: "_updateHandLines",
            value: function _updateHandLines(handIndex, landmarks, videoParams, canvasWidth, canvasHeight) {
                var _this = this;
                var hand = this.hands[handIndex];
                var lineGroup = hand.lineGroup;
                // Determine if this specific hand is currently involved in a grab/scale interaction
                var isThisHandActivelyInteracting = false;
                if (this.interactionMode === 'drag' || this.interactionMode === 'rotate') {
                    isThisHandActivelyInteracting = this.grabbingHandIndex === handIndex && this.pickedUpModel === this.pandaModel;
                } else if (this.interactionMode === 'scale') {
                    // For scale, both hands involved show the effect if scaling is active
                    isThisHandActivelyInteracting = this.scaleInitialPinchDistance !== null && (handIndex === 0 || handIndex === 1);
                } else if (this.interactionMode === 'explode') {
                    isThisHandActivelyInteracting = this.isExploding; // NEW: both hands glow while exploding
                } else if (this.interactionMode === 'animate') {
                    // For animate, the hand controlling animation scrolling (via pinch) shows the effect
                    isThisHandActivelyInteracting = this.animationControlHandIndex === handIndex;
                }
                var currentHandMaterial = handIndex === 0 ? this.fingertipMaterialHand1 : this.fingertipMaterialHand2;
                if (currentHandMaterial) {
                    currentHandMaterial.opacity = isThisHandActivelyInteracting ? this.fingertipGrabOpacity : this.fingertipDefaultOpacity;
                }
                while(lineGroup.children.length){
                    var child = lineGroup.children[0];
                    lineGroup.remove(child);
                    if (child.geometry && !(child.geometry.userData && child.geometry.userData.shared)) child.geometry.dispose();
                // Materials are shared, no need to dispose them here unless they are unique per line/circle
                }
                if (!landmarks || landmarks.length === 0 || !videoParams) {
                    lineGroup.visible = false;
                    return;
                }
                var isAnyLandmarkOffScreen = false;
                var _iteratorNormalCompletion = true, _didIteratorError = false, _iteratorError = undefined;
                try {
                    // First, check if any landmark is off-screen based on unclamped normalized coordinates
                    for(var _iterator = landmarks[Symbol.iterator](), _step; !(_iteratorNormalCompletion = (_step = _iterator.next()).done); _iteratorNormalCompletion = true){
                        var lm = _step.value;
                        var lmOriginalX = lm.x * videoParams.videoNaturalWidth;
                        var lmOriginalY = lm.y * videoParams.videoNaturalHeight;
                        var normX_visible = (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth;
                        var normY_visible = (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight;
                        if (normX_visible < 0 || normX_visible > 1 || normY_visible < 0 || normY_visible > 1) {
                            isAnyLandmarkOffScreen = true;
                            break;
                        }
                    }
                } catch (err) {
                    _didIteratorError = true;
                    _iteratorError = err;
                } finally{
                    try {
                        if (!_iteratorNormalCompletion && _iterator.return != null) {
                            _iterator.return();
                        }
                    } finally{
                        if (_didIteratorError) {
                            throw _iteratorError;
                        }
                    }
                }
                if (isAnyLandmarkOffScreen) {
                    lineGroup.visible = false;
                    return;
                }
                // If all landmarks are on-screen (or would be, before clamping), proceed to calculate points3D for drawing.
                // These points will use clamped coordinates to ensure they are drawn within canvas bounds if very close to edge.
                var points3D = landmarks.map(function(lm) {
                    var lmOriginalX = lm.x * videoParams.videoNaturalWidth;
                    var lmOriginalY = lm.y * videoParams.videoNaturalHeight;
                    var normX_visible = (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth;
                    var normY_visible = (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight;
                    // Clamp values FOR DRAWING purposes
                    normX_visible = Math.max(0, Math.min(1, normX_visible));
                    normY_visible = Math.max(0, Math.min(1, normY_visible));
                    var x = (1 - normX_visible) * canvasWidth - canvasWidth / 2;
                    var y = (1 - normY_visible) * canvasHeight - canvasHeight / 2;
                    return new THREE.Vector3(x, y, 1.1); // Z for fingertip circles, slightly in front of lines
                });
                var lineZ = 1; // Z for connection lines
                this.handConnections.forEach(function(conn) {
                    var p1 = points3D[conn[0]];
                    var p2 = points3D[conn[1]];
                    if (p1 && p2) {
                        // Create points for the line with the correct Z
                        var lineP1 = p1.clone().setZ(lineZ);
                        var lineP2 = p2.clone().setZ(lineZ);
                        var geometry = new THREE.BufferGeometry().setFromPoints([
                            lineP1,
                            lineP2
                        ]);
                        var line = new THREE.Line(geometry, _this.handLineMaterial);
                        lineGroup.add(line);
                    }
                });
                // Draw fingertip circles
                var fingertipRadius = 8; // Radius of the circle for fingertips
                var wristRadius = 12; // Larger radius for the wrist
                var circleSegments = 16; // Smoothness of the circle
                this.fingertipLandmarkIndices.forEach(function(index) {
                    var landmarkPosition = points3D[index];
                    if (landmarkPosition) {
                        var radius = index === 0 ? wristRadius : fingertipRadius; // Use wristRadius for landmark 0
                        var circleGeometry = new THREE.CircleGeometry(radius, circleSegments);
                        // The 'currentHandMaterial' (fetched and opacity-updated above) is used here.
                        var landmarkCircle = new THREE.Mesh(circleGeometry, currentHandMaterial);
                        landmarkCircle.position.copy(landmarkPosition); // Already has Z=1.1
                        // Pulse scaling also depends on 'isThisHandActivelyInteracting'
                        if (isThisHandActivelyInteracting) {
                            // Apply pulsing effect to scale
                            // (1 + sin) / 2 gives a 0-1 range, perfect for modulating amplitude
                            var currentPulseProgress = (1 + Math.sin(_this.clock.elapsedTime * _this.grabbingPulseSpeed)) / 2;
                            var scaleValue = _this.pulseBaseScale + currentPulseProgress * _this.grabbingPulseAmplitude;
                            landmarkCircle.scale.set(scaleValue, scaleValue, 1);
                        } else {
                            landmarkCircle.scale.set(_this.pulseBaseScale, _this.pulseBaseScale, 1); // Reset scale
                        }
                        // Glow halo behind each joint
                        if (!_this.haloGeometry) {
                            _this.haloGeometry = new THREE.CircleGeometry(1, 20);
                            _this.haloGeometry.userData.shared = true;
                        }
                        var halo = new THREE.Mesh(_this.haloGeometry, _this._getHaloMaterial(currentHandMaterial));
                        halo.position.copy(landmarkPosition);
                        halo.position.z = 1.05;
                        halo.scale.set(radius * 2.8 * landmarkCircle.scale.x, radius * 2.8 * landmarkCircle.scale.y, 1);
                        lineGroup.add(halo);
                        lineGroup.add(landmarkCircle);
                    }
                });
                this._drawHandRings(handIndex, points3D, lineGroup); // NEW: HUD rings on palm + wrist
                this._drawTrails(handIndex, points3D, lineGroup, currentHandMaterial.color);
                lineGroup.visible = true;
            }
        },
        {
            key: "_animate",
            value: function _animate() {
                requestAnimationFrame(this._animate.bind(this));
                var deltaTime = this.clock.getDelta();
                // Update hands if tracking
                if (this.gameState === 'tracking') {
                    this._updateHands();
                }
                this._applySmoothMotion(deltaTime);
                // Update animation mixer
                if (this.animationMixer) {
                    this.animationMixer.update(deltaTime);
                }
                this._applyExplode(deltaTime); // NEW: after the animation mixer so explode offsets win
                this._updateLabels();
                this._updateHud();
                this._updateHoloRing();
                // Bounding box helper visibility logic REMOVED
                // _updateGhosts and _updateParticles calls removed.
                // Always render the scene
                this.renderer.render(this.scene, this.camera);
            }
        },
        {
            key: "start",
            value: function start() {
                var _this = this;
                // Add click listener for resuming audio context and potentially restarting on error
                this.renderDiv.addEventListener('click', function() {
                    _this.audioManager.resumeContext();
                    _this.sfx.resume();
                    if (_this.gameState === 'error' || _this.gameState === 'paused') {
                        _this._restartGame(); // Restart tracking
                    }
                });
                console.log('Game setup initiated. Waiting for async operations...');
            // Note: Game interaction now starts automatically after _init completes.
            }
        },
        {
            key: "_updateSpeechBubbleAppearance",
            value: function _updateSpeechBubbleAppearance() {
                if (!this.speechBubble) return;
                var isPlaceholder = this.speechBubble.innerHTML === "..." || this.speechBubble.innerText === "...";
                // Apply active styling only if recognition is generally active AND we are not displaying the placeholder.
                // This means interim/final text will get the active style, but the "..." placeholder will not,
                // even if the recognition service itself is still running in the background.
                var showActiveStyling = this.isSpeechActive && !isPlaceholder;
                var translateY = isPlaceholder ? '-5px' : '0px';
                var scale = showActiveStyling ? '1.15' : '1.0';
                this.speechBubble.style.transform = "translateX(-50%) translateY(".concat(translateY, ") scale(").concat(scale, ")");
                if (showActiveStyling) {
                    // Cyan glow, blue drop shadow, enhanced original shadow
                    // Active speech bubble: brighter color, stronger shadow
                    this.speechBubble.style.boxShadow = '5px 5px 0px #007bff'; // Active blue shadow
                    this.speechBubble.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Keep black border
                    this.speechBubble.style.padding = '18px 28px'; // Slightly larger padding
                    this.speechBubble.style.fontSize = 'clamp(20px, 3.5vw, 26px)'; // Larger font when active
                    this.speechBubble.style.top = '15px'; // Increased top margin when active, reduced from 30px to complement base 10px
                } else {
                    // Default/inactive styling
                    // Default/inactive speech bubble styling
                    this.speechBubble.style.boxShadow = '0 0 22px rgba(0, 229, 255, 0.25)'; // Hard black shadow
                    this.speechBubble.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Black border
                    this.speechBubble.style.padding = '15px 25px';
                    this.speechBubble.style.fontSize = 'clamp(16px, 3vw, 22px)'; // Original font size
                    this.speechBubble.style.top = '10px'; // Original top margin, changed from 20px
                }
            }
        },
        {
            key: "_setupSpeechRecognition",
            value: function _setupSpeechRecognition() {
                var _this = this;
                this.speechManager = new SpeechManager(function(finalTranscript, interimTranscript) {
                    if (finalTranscript) _this._handleVoiceTranscript(finalTranscript);
                    if (_this.speechBubble) {
                        clearTimeout(_this.speechBubbleTimeout);
                        if (finalTranscript) {
                            _this.speechBubble.innerHTML = finalTranscript;
                            _this.speechBubble.style.opacity = '1';
                            _this.speechBubbleTimeout = setTimeout(function() {
                                _this.speechBubble.innerHTML = "...";
                                _this.speechBubble.style.opacity = '0.7';
                                _this._updateSpeechBubbleAppearance(); // Update appearance for "..."
                            }, 2000);
                        } else if (interimTranscript) {
                            _this.speechBubble.innerHTML = '<i style="color: #888;">'.concat(interimTranscript, "</i>");
                            _this.speechBubble.style.opacity = '1';
                        } else {
                            _this.speechBubbleTimeout = setTimeout(function() {
                                if (_this.speechBubble.innerHTML !== "...") {
                                    _this.speechBubble.innerHTML = "...";
                                }
                                _this.speechBubble.style.opacity = '0.7';
                                _this._updateSpeechBubbleAppearance(); // Update appearance for "..."
                            }, 500);
                        }
                        _this._updateSpeechBubbleAppearance();
                    }
                }, function(isActive) {
                    _this.isSpeechActive = isActive;
                    _this._updateSpeechBubbleAppearance();
                }, function(command) {
                    console.log("Game received command: ".concat(command));
                    var validCommands = [
                        'drag',
                        'rotate',
                        'scale',
                        'animate'
                    ];
                    if (validCommands.includes(command.toLowerCase())) {
                        // Voice commands are handled in _handleVoiceTranscript
                    } else {
                        console.warn("Unrecognized command via speech: ".concat(command));
                    }
                });
                // Initialize speech bubble with "..." and apply initial appearance
                if (this.speechBubble) {
                    this.speechBubble.innerHTML = "...";
                    this.speechBubble.style.opacity = '0.7';
                    this._updateSpeechBubbleAppearance(); // Apply initial styles (isSpeechActive will be false)
                }
            // We will call requestPermissionAndStart() on user interaction (e.g., start button)
            }
        },
        {
            key: "_handleVoiceTranscript",
            value: function _handleVoiceTranscript(raw) {
                var text = String(raw).toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
                var now = performance.now();
                // Ignore an identical phrase repeated within 1.5 s. If the recognizer hands us growing text,
                // only act on the newly added words.
                var spoken = text;
                if (spoken === this.lastVoiceText) {
                    if (now - this.lastVoiceTime < 1500) return;
                } else if (this.lastVoiceText && spoken.length > this.lastVoiceText.length &&
                           spoken.indexOf(this.lastVoiceText) === 0 && now - this.lastVoiceTime < 15000) {
                    text = spoken.slice(this.lastVoiceText.length).trim();
                }
                this.lastVoiceText = spoken;
                this.lastVoiceTime = now;
                if (!text) return;

                // ===== NEW: VOICE COMMANDS (explode / X-ray / wireframe / views) =====
                if (/\b(show labels|hide labels|labels?)\b/.test(text)) { this._toggleLabels(); return; }
                if (/\b(explode|exploded view|explosion)\b/.test(text)) { this._setExplode(1); return; }
                if (/\b(assemble|reassemble|collapse)\b/.test(text)) { this._setExplode(0); return; }
                if (/\bx ?rays?\b/.test(text)) { this._toggleXray(); return; }              // "x-ray", "xray", "x ray"
                if (/\bwire ?frames?\b/.test(text)) { this._toggleWireframe(); return; }    // "wireframe"
                if (/\b(normal|solid)\b/.test(text)) { this._restoreVisuals(); this._voiceDone("Normal View"); return; }
                if (/\btop view\b/.test(text)) { this._setView('top'); return; }
                if (/\bside view\b/.test(text)) { this._setView('side'); return; }
                if (/\b(front view|reset)\b/.test(text)) { this._resetModel(); return; }    // smooth reset to default front view
                // ===== END NEW =====

                var modeMatch = text.match(/\b(drag|rotate|scale|animate)\b/);
                var wantsOff = /\b(deactivate|disable|stop|exit)\b/.test(text) || /\bturn off\b/.test(text);
                if (modeMatch) {
                    this._setModeActive(modeMatch[1], !wantsOff);
                } else if (/\b(reset|recenter|center)\b/.test(text)) {
                    this._resetModel();
                } else if (/\bnext\b/.test(text)) {
                    this._stepAnimation(1);
                } else if (/\b(previous|back)\b/.test(text)) {
                    this._stepAnimation(-1);
                }
            }
        },
        {
            key: "_setModeActive",
            value: function _setModeActive(mode, active) {
                if (mode === 'animate') {
                    if (active && this.interactionMode !== 'animate') this._setInteractionMode('animate');
                    else if (!active && this.interactionMode === 'animate') this._setInteractionMode('drag');
                } else {
                    this.enabledModes[mode] = active;
                    if (active && this.interactionMode === 'animate') this._setInteractionMode(mode);
                    if (!active) {
                        this.isModelTouched = false;
                        this.grabbingHandIndex = -1;
                        this.pickedUpModel = null;
                        this.rotateLastHandX = null;
                        this.rotateLastHandY = null;
                        this.scaleInitialPinchDistance = null;
                        this.scaleInitialModelScale = null;
                    }
                }
                var label = mode.charAt(0).toUpperCase() + mode.slice(1);
                this._flashMessage(label + (active ? " on" : " off"));
                this._showVoiceStatus(label + (active ? " On" : " Off")); // NEW
            }
        },
        // ===== NEW: VOICE COMMAND ACTIONS =====
        {
            key: "_resetModel",
            // "reset" / "front view": smoothly returns rotation, position and scale to the default centered front view
            value: function _resetModel() {
                if (!this.pandaModel) return;
                this._releaseGestures();
                this.holdPose = false;
                this.explodeTarget = 0; // NEW: default view is assembled
                this.viewTween = {
                    pos: new THREE.Vector3(0, this.renderDiv.clientHeight * -0.45, -1000),
                    quat: new THREE.Quaternion(),
                    scale: 80
                };
                this._voiceDone("Reset View");
            }
        },
        {
            key: "_setView",
            // "top view" (rotation.x = PI/2) / "side view" (rotation.y = PI/2), eased smoothly
            value: function _setView(kind) {
                if (!this.pandaModel) return;
                this._releaseGestures();
                var euler = kind === 'top' ? new THREE.Euler(Math.PI / 2, 0, 0) : new THREE.Euler(0, Math.PI / 2, 0);
                this.viewTween = { pos: null, quat: new THREE.Quaternion().setFromEuler(euler), scale: null };
                this.holdPose = true; // Don't let return-to-original undo the view
                this._voiceDone(kind === 'top' ? "Top View" : "Side View");
            }
        },
        {
            key: "_releaseGestures",
            value: function _releaseGestures() {
                this.isModelTouched = false;
                this.grabbingHandIndex = -1;
                this.pickedUpModel = null;
                this.rotateLastHandX = null;
                this.rotateLastHandY = null;
                this.scaleInitialPinchDistance = null;
                this.scaleInitialModelScale = null;
                this.dragTarget = null;
                this.scaleTarget = null;
                this.rotPendingYaw = 0;
                this.rotPendingPitch = 0;
                this.pullPart = null;
                this.infoPart = null;
            }
        },
        {
            key: "_toggleXray",
            value: function _toggleXray() {
                if (!this.pandaModel) { this._voiceDone("No model loaded"); return; }
                this._setXray(!this.xrayOn);
                this._voiceDone(this.xrayOn ? "X-Ray Mode" : "X-Ray Off");
            }
        },
        {
            key: "_setXray",
            // Swaps every mesh to a semi-transparent glowing material, remembering the originals so they can be restored
            value: function _setXray(on) {
                var m = this.pandaModel;
                if (!m) return;
                var _this = this;
                if (on && !this.xrayOn) {
                    this.originalMaterials = new Map();
                    if (!this.xrayMaterial) {
                        this.xrayMaterial = new THREE.MeshBasicMaterial({
                            color: 0x00e5ff,
                            transparent: true,
                            opacity: 0.35,
                            depthWrite: false,
                            blending: THREE.AdditiveBlending, // glow
                            side: THREE.DoubleSide
                        });
                    }
                    this.xrayMaterial.wireframe = this.wireframeOn;
                    m.traverse(function(o) {
                        if (o.isMesh) {
                            _this.originalMaterials.set(o, o.material);
                            o.material = _this.xrayMaterial;
                        }
                    });
                    this.xrayOn = true;
                } else if (!on && this.xrayOn) {
                    if (this.originalMaterials) {
                        this.originalMaterials.forEach(function(mat, mesh) { mesh.material = mat; });
                    }
                    this.originalMaterials = null;
                    this.xrayOn = false;
                }
            }
        },
        {
            key: "_toggleWireframe",
            value: function _toggleWireframe() {
                if (!this.pandaModel) { this._voiceDone("No model loaded"); return; }
                this.wireframeOn = !this.wireframeOn;
                this._applyWireframe();
                this._voiceDone(this.wireframeOn ? "Wireframe On" : "Wireframe Off");
            }
        },
        {
            key: "_applyWireframe",
            // Sets material.wireframe on every mesh material (current ones and the saved originals)
            value: function _applyWireframe() {
                var flag = this.wireframeOn;
                var setFlag = function(mat) {
                    var list = Array.isArray(mat) ? mat : [mat];
                    list.forEach(function(mt) { if (mt) mt.wireframe = flag; });
                };
                if (this.pandaModel) {
                    this.pandaModel.traverse(function(o) { if (o.isMesh && o.material) setFlag(o.material); });
                }
                if (this.originalMaterials) {
                    this.originalMaterials.forEach(function(mat) { setFlag(mat); });
                }
                if (this.xrayMaterial) this.xrayMaterial.wireframe = flag;
            }
        },
        {
            key: "_restoreVisuals",
            // "normal" / "solid": back to the original materials, wireframe off
            value: function _restoreVisuals() {
                this._setXray(false);
                if (this.wireframeOn) {
                    this.wireframeOn = false;
                    this._applyWireframe();
                }
            }
        },
        {
            key: "_showVoiceStatus",
            // Shows e.g. "Voice: X-Ray Mode" inside the bottom HUD pill for a few seconds
            value: function _showVoiceStatus(label, prefix) {
                var _this = this;
                if (!this.hudVoice) return;
                this.hudVoice.textContent = (prefix === undefined ? "Voice: " : prefix) + label;
                this.hudVoice.classList.add('show');
                clearTimeout(this.voiceStatusTimeout);
                this.voiceStatusTimeout = setTimeout(function() { _this.hudVoice.classList.remove('show'); }, 2600);
            }
        },
        {
            key: "_voiceDone",
            value: function _voiceDone(label, prefix) {
                this._showVoiceStatus(label, prefix);
                this.sfx.confirm();
            }
        },
        // ===== END NEW =====
        {
            key: "_stepAnimation",
            value: function _stepAnimation(direction) {
                var names = Object.keys(this.animationActions);
                if (names.length === 0) {
                    this._flashMessage("This model has no animations");
                    return;
                }
                var currentIndex = -1;
                for (var j = 0; j < names.length; j++) {
                    if (this.animationActions[names[j]] === this.currentAction) { currentIndex = j; break; }
                }
                var nextIndex = (currentIndex + direction + names.length) % names.length;
                this._playAnimation(names[nextIndex]);
                this._flashMessage(names[nextIndex]);
                this._showVoiceStatus("Animation: " + names[nextIndex]); // NEW
            }
        },
        {
            key: "_flashMessage",
            value: function _flashMessage(message) {
                var _this = this;
                if (!this.instructionTextElement) return;
                this.instructionTextElement.innerText = message;
                this.sfx.confirm();
                clearTimeout(this.voiceFlashTimeout);
                this.voiceFlashTimeout = setTimeout(function() {
                    _this._updateInstructionText();
                }, 1800);
            }
        },
        {
            key: "_setupFx",
            value: function _setupFx() {
                var style = document.createElement('style');
                style.textContent = HOLO_CSS;
                document.head.appendChild(style);
                // Cool, darkened camera feed so the model and hands stand out
                this._applyVideoFilter(); // NEW: driven by the DIM slider and B&W button
                // Vignette and scan lines over the scene
                var fx = document.createElement('div');
                fx.id = 'fx-overlay';
                this.renderDiv.appendChild(fx);
                // HUD readout with gesture icon
                var hud = document.createElement('div');
                hud.id = 'holo-hud';
                hud.innerHTML = '<svg id="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + HUD_ICONS.ready + '</svg>' +
                    '<div><div id="hud-gesture">Ready</div><div id="hud-stats">Size 100%   Tilt 0\u00b0 / 0\u00b0</div><div id="hud-voice"></div></div>';
                this.renderDiv.appendChild(hud);
                this.hudElement = hud;
                this.hudIcon = hud.querySelector('#hud-icon');
                this.hudGesture = hud.querySelector('#hud-gesture');
                this.hudStats = hud.querySelector('#hud-stats');
                this.hudVoice = hud.querySelector('#hud-voice'); // NEW: voice status line
                // Upload button (images become 3D models; .glb/.gltf models load as before)
                var upBtn = document.createElement('button');
                upBtn.id = 'upload-btn';
                upBtn.type = 'button';
                upBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M12 4l-4 4M12 4l4 4M4 20h16"/></svg>Add image or model';
                var upInput = document.createElement('input');
                upInput.type = 'file';
                upInput.accept = 'image/*,.glb,.gltf';
                upInput.style.display = 'none';
                var self = this;
                upBtn.addEventListener('click', function() { upInput.click(); });
                upInput.addEventListener('change', function() {
                    var f = upInput.files && upInput.files[0];
                    if (f) self._handleDroppedFile(f);
                    upInput.value = '';
                });
                this.renderDiv.appendChild(upBtn);
                this.renderDiv.appendChild(upInput);
                // ===== NEW: HOLO-EXPLORER style control panel (top right) =====
                var panel = document.createElement('div');
                panel.id = 'ctl-panel';
                panel.innerHTML = '<button type="button" class="ctl-btn" id="ctl-bw">B&amp;W OFF</button>' +
                    '<button type="button" class="ctl-btn" id="ctl-labels">Labels OFF</button>' +
                    '<div class="ctl-btn ctl-static" id="ctl-cam">Camera</div>' +
                    '<div class="ctl-btn ctl-dim">Dim <input type="range" id="ctl-dim" min="0" max="100" value="' + this.videoDim + '"><span id="ctl-dim-val">' + this.videoDim + '%</span></div>';
                this.renderDiv.appendChild(panel);
                panel.querySelector('#ctl-bw').addEventListener('click', function() {
                    self.videoBW = !self.videoBW;
                    panel.querySelector('#ctl-bw').textContent = 'B&W ' + (self.videoBW ? 'ON' : 'OFF');
                    self._applyVideoFilter();
                });
                panel.querySelector('#ctl-labels').addEventListener('click', function() { self._toggleLabels(); });
                panel.querySelector('#ctl-dim').addEventListener('input', function(e) {
                    self.videoDim = parseInt(e.target.value, 10);
                    panel.querySelector('#ctl-dim-val').textContent = self.videoDim + '%';
                    self._applyVideoFilter();
                });
                // Show which camera is in use once the stream is live
                var camTries = 0;
                var camTimer = setInterval(function() {
                    var stream = self.videoElement && self.videoElement.srcObject;
                    var track = stream && stream.getVideoTracks && stream.getVideoTracks()[0];
                    if (track && track.label) {
                        panel.querySelector('#ctl-cam').textContent = 'Camera: ' + track.label.replace(/\s*\([0-9a-f:]+\)\s*$/i, '');
                        clearInterval(camTimer);
                    } else if (++camTries > 40) { clearInterval(camTimer); }
                }, 750);
                // Keyboard: E = explode / assemble, L = labels
                window.addEventListener('keydown', function(e) {
                    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
                    var key = (e.key || '').toLowerCase();
                    if (key === 'e') self._setExplode(self.explodeTarget > 0 ? 0 : 1, "Key: ");
                    else if (key === 'l') self._toggleLabels();
                });
                // ===== END NEW =====
                // Boot screen
                var boot = document.createElement('div');
                boot.id = 'boot-screen';
                boot.innerHTML = '<div class="boot-core"><svg class="boot-logo" viewBox="0 0 64 64" fill="none"><path d="M32 6 55 19v26L32 58 9 45V19z" stroke="#00e5ff" stroke-width="3"/><path d="M32 6v26m0 0 23-13M32 32 9 19m23 13v26" stroke="#7c5cff" stroke-width="2"/></svg>' +
                    '<div class="boot-name">HOLOSENSE</div><div class="boot-bar"><div id="boot-fill"></div></div><div id="boot-status">Initializing sensors</div></div>';
                this.renderDiv.appendChild(boot);
                this.bootElement = boot;
                var _this = this;
                setTimeout(function() { _this._hideBoot(); }, 25000); // Failsafe so the screen never gets stuck
            }
        },
        {
            key: "_bootStatus",
            value: function _bootStatus(text, pct) {
                var st = document.getElementById('boot-status');
                var fill = document.getElementById('boot-fill');
                if (st) st.textContent = text;
                if (fill) fill.style.width = pct + '%';
            }
        },
        {
            key: "_hideBoot",
            value: function _hideBoot() {
                var b = this.bootElement;
                if (!b || b.classList.contains('hide')) return;
                b.classList.add('hide');
                setTimeout(function() { if (b.parentNode) b.parentNode.removeChild(b); }, 800);
            }
        },
        {
            key: "_getHaloMaterial",
            value: function _getHaloMaterial(baseMaterial) {
                if (!this.haloMaterial) {
                    this.haloMaterial = new THREE.MeshBasicMaterial({
                        transparent: true,
                        opacity: 0.16,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    });
                }
                this.haloMaterial.color.copy(baseMaterial.color);
                return this.haloMaterial;
            }
        },
        {
            key: "_drawTrails",
            value: function _drawTrails(handIndex, points3D, lineGroup, color) {
                var now = performance.now();
                var trail = this.handTrails[handIndex];
                if (now - trail.last > 250) trail.tips = {}; // Hand was gone, start fresh
                trail.last = now;
                if (!this.trailMaterial) {
                    this.trailMaterial = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending });
                }
                var maxLen = 12;
                var _this = this;
                [4, 8].forEach(function(idx) {
                    var arr = trail.tips[idx] || (trail.tips[idx] = []);
                    arr.push(points3D[idx].clone().setZ(0.95));
                    if (arr.length > maxLen) arr.shift();
                    if (arr.length < 2) return;
                    var pos = new Float32Array(arr.length * 3);
                    var col = new Float32Array(arr.length * 3);
                    for (var i = 0; i < arr.length; i++) {
                        var f = i / (arr.length - 1);
                        f = f * f; // Fade toward the tail
                        pos[i * 3] = arr[i].x; pos[i * 3 + 1] = arr[i].y; pos[i * 3 + 2] = arr[i].z;
                        col[i * 3] = color.r * f; col[i * 3 + 1] = color.g * f; col[i * 3 + 2] = color.b * f;
                    }
                    var g = new THREE.BufferGeometry();
                    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
                    lineGroup.add(new THREE.Line(g, _this.trailMaterial));
                });
            }
        },
        {
            key: "_applyHologram",
            value: function _applyHologram(model) {
                var u = this.holoUniforms;
                var frag = [
                    // Glowing blue-white hologram: bright rim, dim body, fine scan lines, additive transparency
                    "float holoRim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 1.8);",
                    "float holoScan = 0.5 + 0.5 * sin(gl_FragCoord.y * 0.9 - uTime * 3.5);",
                    "float holoDots = step(0.55, fract(gl_FragCoord.x * 0.25)) * 0.12;",
                    "float holoLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));",
                    "vec3 holoCol = vec3(0.25, 0.85, 1.0);",
                    "vec3 hologram = holoCol * (0.28 + holoLum * 0.55) + vec3(0.75, 0.95, 1.0) * holoRim * (0.9 + uGlow * 1.2);",
                    "hologram *= 0.82 + 0.18 * holoScan + holoDots;",
                    "gl_FragColor = vec4(hologram, clamp(0.34 + holoRim * 0.7 + uGlow * 0.15, 0.0, 0.95));",
                    "#include <dithering_fragment>"
                ].join("\n");
                model.traverse(function(o) {
                    if (!o.isMesh || !o.material) return;
                    var isArray = Array.isArray(o.material);
                    var mats = isArray ? o.material : [o.material];
                    var out = mats.map(function(m) {
                        // Only lit PBR materials have the normal / view data the effect needs
                        if (!m || m.userData.holo || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return m;
                        var c = m.clone();
                        c.userData.holo = true;
                        c.transparent = true;                  // NEW: additive glow like a projected hologram
                        c.blending = THREE.AdditiveBlending;
                        c.depthWrite = false;
                        c.onBeforeCompile = function(shader) {
                            shader.uniforms.uTime = u.uTime;
                            shader.uniforms.uGlow = u.uGlow;
                            shader.fragmentShader = shader.fragmentShader
                                .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uGlow;')
                                .replace('#include <dithering_fragment>', frag);
                        };
                        c.customProgramCacheKey = function() { return 'holosense-holo2'; };
                        c.needsUpdate = true;
                        return c;
                    });
                    o.material = isArray ? out : out[0];
                });
            }
        },
        {
            key: "_updateHoloRing",
            value: function _updateHoloRing() {
                if (!this.pandaModel) {
                    if (this.holoRing) this.holoRing.visible = false;
                    if (this.holoCore) this.holoCore.visible = false;
                    return;
                }
                if (this.holoCore) this.holoCore.visible = false;
                if (!this.holoRing) {
                    var mk = function(inner, outer, opacity) {
                        return new THREE.Mesh(new THREE.RingGeometry(inner, outer, 72), new THREE.MeshBasicMaterial({
                            color: 0x00e5ff, transparent: true, opacity: opacity, side: THREE.DoubleSide,
                            blending: THREE.AdditiveBlending, depthWrite: false
                        }));
                    };
                    var group = new THREE.Group();
                    this.holoRingOuter = mk(0.96, 1.0, 0.7);
                    this.holoRingInner = mk(0.58, 0.6, 0.45);
                    group.add(this.holoRingOuter);
                    group.add(this.holoRingInner);
                    this.scene.add(group);
                    this.holoRing = group;
                    this._ringCache = null;
                }
                this._ringFrame = (this._ringFrame || 0) + 1;
                if (!this._ringCache || this._ringFrame % 8 === 0) {
                    var box = new THREE.Box3().setFromObject(this.pandaModel);
                    if (box.isEmpty()) return;
                    var size = new THREE.Vector3();
                    box.getSize(size);
                    this._ringCache = {
                        cx: (box.min.x + box.max.x) / 2, cy: (box.min.y + box.max.y) / 2, minY: box.min.y,
                        r: Math.max(60, Math.max(size.x, size.y * 0.5) * 0.7),
                        px: this.pandaModel.position.x, py: this.pandaModel.position.y, sc: this.pandaModel.scale.x
                    };
                }
                // Between recalculations, follow the model's movement and size cheaply
                var rc = this._ringCache;
                var ratio = this.pandaModel.scale.x / rc.sc;
                var r = rc.r * ratio;
                this.holoRing.visible = true;
                this.holoRing.position.set(rc.cx + (this.pandaModel.position.x - rc.px), rc.minY + (this.pandaModel.position.y - rc.py) + 4, this.pandaModel.position.z - 5);
                this.holoRing.scale.set(r, r * 0.28, 1);
                var pulse = 1 + 0.06 * Math.sin(this.clock.elapsedTime * 2);
                this.holoRingInner.scale.set(pulse, pulse, 1);
                var glow = this.holoUniforms.uGlow.value;
                this.holoRingOuter.material.opacity = 0.5 + 0.45 * glow;
                this.holoRingInner.material.opacity = 0.3 + 0.4 * glow;
                // (glowing core light removed on request; _updateHoloCore is no longer called)
            }
        },
        {
            key: "_updateHud",
            value: function _updateHud() {
                this.holoUniforms.uTime.value = this.clock.elapsedTime;
                var g = 'ready';
                if (this.interactionMode === 'animate') g = 'animate';
                else if (this.thumbHoldFrames >= 3 && this.lastThumbDir !== 0 && this.enabledModes.scale) g = this.lastThumbDir > 0 ? 'grow' : 'shrink';
                else if (this.scaleInitialPinchDistance !== null) g = 'resize';
                else if (this.isExploding) g = 'explode'; // NEW
                else if (this.isRotatingModel) g = 'rotate';
                else if (this.grabbingHandIndex !== -1 && this.isModelTouched) g = 'drag';
                var sizePct = this.pandaModel ? Math.round(this.pandaModel.scale.x / 80 * 100) : 100;
                if (g !== this.activeGesture) {
                    if (g !== 'ready') this.sfx.start(g);
                    else this.sfx.release();
                    this.activeGesture = g;
                    this.hudIcon.innerHTML = HUD_ICONS[g];
                    this.hudGesture.textContent = HUD_LABELS[g];
                    this.hudElement.classList.toggle('active', g !== 'ready');
                }
                if (g === 'grow' || g === 'shrink' || g === 'resize') {
                    var step = Math.round(sizePct / 5);
                    if (step !== this.lastSizeStep) this.sfx.tick(sizePct);
                    this.lastSizeStep = step;
                } else {
                    this.lastSizeStep = Math.round(sizePct / 5);
                }
                var target = (g === 'ready' || g === 'animate') ? 0 : 1;
                this.holoUniforms.uGlow.value += (target - this.holoUniforms.uGlow.value) * 0.12;
                this.hudFrame++;
                if (this.hudFrame % 4 === 0 && this.pandaModel) {
                    var e = new THREE.Euler().setFromQuaternion(this.pandaModel.quaternion, 'YXZ');
                    var deg = function(v) { return Math.round(v * 180 / Math.PI); };
                    this.hudStats.textContent = "Size " + sizePct + "%   Tilt " + deg(e.x) + "\u00b0 / " + deg(e.y) + "\u00b0" +
                        (this.explodeParts.length > 1 ? "   Explode " + Math.round(this.explodeFactor * 100) + "%" : ""); // NEW: explode percentage
                }
            }
        },
        {
            key: "_handleDroppedFile",
            value: function _handleDroppedFile(file) {
                var name = file.name.toLowerCase();
                var type = (file.type || '').toLowerCase();
                if (type.indexOf('image/') === 0 || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name)) {
                    this._loadImageAsModel(file);
                } else if (name.endsWith('.glb') || name.endsWith('.gltf')) {
                    this._loadDroppedModel(file);
                } else {
                    this._holdMessage("Unsupported file. Add an image, .glb or .gltf", 3000);
                }
            }
        },
        {
            key: "_holdMessage",
            value: function _holdMessage(text, restoreAfterMs) {
                var _this = this;
                if (!this.instructionTextElement) return;
                clearTimeout(this.voiceFlashTimeout);
                this.instructionTextElement.innerText = text;
                if (restoreAfterMs) {
                    this.voiceFlashTimeout = setTimeout(function() { _this._updateInstructionText(); }, restoreAfterMs);
                }
            }
        },
        {
            key: "_loadImageAsModel",
            value: function _loadImageAsModel(file) {
                var _this = this;
                if (this._imageBusy) {
                    this._holdMessage("Still building the previous model. One moment", 2500);
                    return;
                }
                this._imageBusy = true;
                this._holdMessage("Reading image...");
                var url = URL.createObjectURL(file);
                var img = new Image();
                img.onload = function() {
                    _this._buildImageModel(img).then(function() {
                        _this._flashMessage("3D model ready. Open palm to rotate");
                    }).catch(function(err) {
                        console.error("Image to 3D failed:", err);
                        _this._holdMessage("Could not build a 3D model from this image", 4000);
                    }).then(function() {
                        _this._imageBusy = false;
                        URL.revokeObjectURL(url);
                    });
                };
                img.onerror = function() {
                    _this._imageBusy = false;
                    URL.revokeObjectURL(url);
                    _this._holdMessage("Could not read this image", 4000);
                };
                img.src = url;
            }
        },
        {
            key: "_estimateDepth",
            value: function _estimateDepth(canvas) {
                var _this = this;
                return (async function() {
                    var mod, pipe, out, d, arr, i;
                    {
                        {
                            try {
                                if (!_this._depthPipeline) {
                                    _this._holdMessage("Loading depth AI (first time downloads about 30 MB)...");
                                    mod = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
                                    mod.env.allowLocalModels = false;
                                    pipe = await mod.pipeline('depth-estimation', 'Xenova/depth-anything-small-hf', {
                                        progress_callback: function(p) {
                                            if (p && p.status === 'progress' && typeof p.progress === 'number') {
                                                _this._holdMessage("Downloading depth AI " + Math.round(p.progress) + "%");
                                            }
                                        }
                                    });
                                    _this._depthPipeline = pipe;
                                }
                                _this._holdMessage("Estimating depth...");
                                await new Promise(function(r) { setTimeout(r, 30); }); // Let the message paint
                                out = await _this._depthPipeline(canvas.toDataURL('image/jpeg', 0.92));
                                d = out.depth;
                                arr = new Float32Array(d.width * d.height);
                                for (i = 0; i < arr.length; i++) arr[i] = d.data[i * (d.channels || 1)];
                                return { data: arr, w: d.width, h: d.height };
                            } catch (e) {
                                console.warn("Depth AI unavailable, using brightness depth instead:", e);
                                return null;
                            }
                        }
                    }
                })();
            }
        },
        {
            key: "_buildImageModel",
            value: function _buildImageModel(img) {
                var _this = this;
                return (async function() {
                    // 1. Texture canvas (max 1024px) and alpha check
                    var maxTex = 1024;
                    var k = Math.min(1, maxTex / Math.max(img.naturalWidth, img.naturalHeight));
                    var tw = Math.max(2, Math.round(img.naturalWidth * k));
                    var th = Math.max(2, Math.round(img.naturalHeight * k));
                    var tex = document.createElement('canvas');
                    tex.width = tw; tex.height = th;
                    var tctx = tex.getContext('2d', { willReadFrequently: true });
                    tctx.drawImage(img, 0, 0, tw, th);
                    var probe = tctx.getImageData(0, 0, tw, th).data;
                    var hasAlpha = false;
                    for (var a = 3; a < probe.length; a += 4 * 37) {
                        if (probe[a] < 250) { hasAlpha = true; break; }
                    }
                    // 2. Depth map: AI if available, otherwise brightness
                    var depth = await _this._estimateDepth(tex);
                    var dw, dh, dd;
                    if (depth) {
                        dw = depth.w; dh = depth.h; dd = depth.data;
                    } else {
                        dw = Math.min(tw, 192); dh = Math.max(2, Math.round(dw * th / tw));
                        var sc = document.createElement('canvas');
                        sc.width = dw; sc.height = dh;
                        var sctx = sc.getContext('2d', { willReadFrequently: true });
                        sctx.drawImage(tex, 0, 0, dw, dh);
                        var px = sctx.getImageData(0, 0, dw, dh).data;
                        dd = new Float32Array(dw * dh);
                        for (var q = 0; q < dd.length; q++) dd[q] = 0.299 * px[q * 4] + 0.587 * px[q * 4 + 1] + 0.114 * px[q * 4 + 2];
                    }
                    _this._holdMessage("Building 3D mesh...");
                    await new Promise(function(r) { setTimeout(r, 30); });
                    // 3. Normalize depth to 0..1 using 2nd and 98th percentiles
                    var sorted = Array.prototype.slice.call(dd).sort(function(m, n) { return m - n; });
                    var lo = sorted[Math.floor(sorted.length * 0.02)];
                    var hi = sorted[Math.floor(sorted.length * 0.98)];
                    if (hi - lo < 1e-6) hi = lo + 1;
                    var norm = new Float32Array(dd.length);
                    for (var z = 0; z < dd.length; z++) norm[z] = Math.max(0, Math.min(1, (dd[z] - lo) / (hi - lo)));
                    // light smoothing (two box blur passes)
                    for (var pass = 0; pass < 2; pass++) {
                        var tmp = new Float32Array(norm.length);
                        for (var yy = 0; yy < dh; yy++) {
                            for (var xx = 0; xx < dw; xx++) {
                                var sum = 0, cnt = 0;
                                for (var oy = -1; oy <= 1; oy++) {
                                    for (var ox = -1; ox <= 1; ox++) {
                                        var sx = xx + ox, sy = yy + oy;
                                        if (sx >= 0 && sx < dw && sy >= 0 && sy < dh) { sum += norm[sy * dw + sx]; cnt++; }
                                    }
                                }
                                tmp[yy * dw + xx] = sum / cnt;
                            }
                        }
                        norm = tmp;
                    }
                    var sample = function(u, v) {
                        var fx = u * (dw - 1), fy = v * (dh - 1);
                        var x0 = Math.floor(fx), y0 = Math.floor(fy);
                        var x1 = Math.min(dw - 1, x0 + 1), y1 = Math.min(dh - 1, y0 + 1);
                        var tx = fx - x0, ty = fy - y0;
                        var top = norm[y0 * dw + x0] * (1 - tx) + norm[y0 * dw + x1] * tx;
                        var bot = norm[y1 * dw + x0] * (1 - tx) + norm[y1 * dw + x1] * tx;
                        return top * (1 - ty) + bot * ty;
                    };
                    // 4. Size: about 42% of screen height, capped by width. World units at the default 80x scale.
                    var aspect = tw / th;
                    var vh = _this.renderDiv.clientHeight, vw = _this.renderDiv.clientWidth;
                    var pxH = vh * 0.42;
                    var pxW = pxH * aspect;
                    if (pxW > vw * 0.7) { pxW = vw * 0.7; pxH = pxW / aspect; }
                    var W = pxW / 80, H = pxH / 80;
                    var T = 0.25 * Math.max(W, H); // relief thickness
                    // 5. Front relief grid
                    var longSegs = 150;
                    var nx = aspect >= 1 ? longSegs : Math.max(8, Math.round(longSegs * aspect));
                    var ny = aspect >= 1 ? Math.max(8, Math.round(longSegs / aspect)) : longSegs;
                    var vcount = (nx + 1) * (ny + 1);
                    var pos = new Float32Array(vcount * 3);
                    var uvs = new Float32Array(vcount * 2);
                    for (var j = 0; j <= ny; j++) {
                        for (var i = 0; i <= nx; i++) {
                            var vi = j * (nx + 1) + i;
                            var u = i / nx, v = j / ny;
                            pos[vi * 3] = (u - 0.5) * W;
                            pos[vi * 3 + 1] = (1 - v) * H; // origin at bottom center, like the default model
                            pos[vi * 3 + 2] = sample(u, v) * T;
                            uvs[vi * 2] = u;
                            uvs[vi * 2 + 1] = 1 - v;
                        }
                    }
                    var idx = [];
                    for (var j2 = 0; j2 < ny; j2++) {
                        for (var i2 = 0; i2 < nx; i2++) {
                            var a0 = j2 * (nx + 1) + i2, b0 = a0 + 1, c0 = a0 + (nx + 1), d0 = c0 + 1;
                            idx.push(a0, c0, b0, b0, c0, d0);
                        }
                    }
                    var fg = new THREE.BufferGeometry();
                    fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    fg.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
                    fg.setIndex(idx);
                    fg.computeVertexNormals();
                    var map = new THREE.CanvasTexture(tex);
                    map.colorSpace = THREE.SRGBColorSpace;
                    map.anisotropy = 4;
                    var frontMat = new THREE.MeshStandardMaterial({
                        map: map, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide,
                        alphaTest: hasAlpha ? 0.5 : 0, transparent: false
                    });
                    var group = new THREE.Group();
                    group.add(new THREE.Mesh(fg, frontMat));
                    // 6. Solid back and side walls (skipped for cut-out images with transparency)
                    if (!hasAlpha) {
                        var zb = -0.05 * Math.max(W, H);
                        var wp = [];
                        var P = function(ii, jj) { var n = jj * (nx + 1) + ii; return [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]]; };
                        var Bk = function(pt) { return [pt[0], pt[1], zb]; };
                        var quad = function(p1, p2) {
                            var b1 = Bk(p1), b2 = Bk(p2);
                            wp.push.apply(wp, p1.concat(p2, b2, p1, b2, b1));
                        };
                        for (var ei = 0; ei < nx; ei++) { quad(P(ei, 0), P(ei + 1, 0)); quad(P(ei, ny), P(ei + 1, ny)); }
                        for (var ej = 0; ej < ny; ej++) { quad(P(0, ej), P(0, ej + 1)); quad(P(nx, ej), P(nx, ej + 1)); }
                        var x0b = -W / 2, x1b = W / 2;
                        wp.push(x0b, 0, zb, x1b, 0, zb, x1b, H, zb, x0b, 0, zb, x1b, H, zb, x0b, H, zb);
                        var bg = new THREE.BufferGeometry();
                        bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wp), 3));
                        bg.computeVertexNormals();
                        var backMat = new THREE.MeshStandardMaterial({
                            color: 0x10304a, emissive: 0x00404f, roughness: 0.5, metalness: 0.3,
                            flatShading: true, side: THREE.DoubleSide
                        });
                        group.add(new THREE.Mesh(bg, backMat));
                    }
                    group.userData.imageModel = true;
                    _this._installModel(group);
                })();
            }
        },
        {
            key: "_installModel",
            value: function _installModel(group) {
                var _this = this;
                this._restoreVisuals(); // NEW: undo X-ray / wireframe on the old model before replacing it
                this._clearExplode(); // NEW (image models are a single relief, nothing to explode)
                if (this.pandaModel) {
                    this.scene.remove(this.pandaModel);
                    if (this.animationMixer) {
                        this.animationMixer.stopAllAction();
                    }
                    if (this.pandaModel.userData && this.pandaModel.userData.imageModel) {
                        this.pandaModel.traverse(function(o) {
                            if (o.geometry) o.geometry.dispose();
                            if (o.material) {
                                if (o.material.map) o.material.map.dispose();
                                o.material.dispose();
                            }
                        });
                    }
                }
                this.currentAction = null;
                while (this.animationButtonsContainer.firstChild) {
                    this.animationButtonsContainer.removeChild(this.animationButtonsContainer.firstChild);
                }
                this.animationActions = {};
                this.animationClips = [];
                this.pandaModel = group;
                this.viewTween = null; this.holdPose = false; // NEW
                this.pandaModel.scale.set(80, 80, 80);
                this.pandaModel.position.set(0, this.renderDiv.clientHeight * -0.45, -1000);
                this.pandaModel.quaternion.identity();
                this.scaleTarget = null; this.dragTarget = null; this.rotPendingYaw = 0; this.rotPendingPitch = 0;
                this.scene.add(this.pandaModel);
                this.animationMixer = new THREE.AnimationMixer(this.pandaModel);
                this.isModelTouched = false;
                this.grabbingHandIndex = -1;
                this.pickedUpModel = null;
                this.rotateLastHandX = null;
                this.rotateLastHandY = null;
                this.scaleInitialPinchDistance = null;
                this.scaleInitialModelScale = null;
                this.animationControlHandIndex = -1;
                this.animationControlInitialPinchY = null;
                this._updateInteractionModeButtonStyles();
            }
        },
        {
            key: "_applySmoothMotion",
            value: function _applySmoothMotion(dt) {
                var m = this.pandaModel;
                if (!m) return;
                dt = Math.min(dt, 0.05);
                // Drag: glide to the pinch point (fast follow, no overshoot)
                if (this.dragTarget && this.isModelTouched && this.pickedUpModel === m) {
                    var ad = 1 - Math.exp(-dt * 34);
                    m.position.x += (this.dragTarget.x - m.position.x) * ad;
                    m.position.y += (this.dragTarget.y - m.position.y) * ad;
                }
                // Rotate: apply queued rotation a little each frame
                if (this.rotPendingYaw !== 0 || this.rotPendingPitch !== 0) {
                    var ar = 1 - Math.exp(-dt * 20);
                    var sy = this.rotPendingYaw * ar;
                    var sp = this.rotPendingPitch * ar;
                    if (Math.abs(sy) > 1e-5) m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), sy);
                    if (Math.abs(sp) > 1e-5) m.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), sp);
                    this.rotPendingYaw -= sy;
                    this.rotPendingPitch -= sp;
                    if (Math.abs(this.rotPendingYaw) < 1e-4) this.rotPendingYaw = 0;
                    if (Math.abs(this.rotPendingPitch) < 1e-4) this.rotPendingPitch = 0;
                }
                // Return to the original pose shortly after you let go
                var gestureActive = this.isModelTouched || this.isRotatingModel || this.isExploding || this.scaleInitialPinchDistance !== null ||
                    (this.thumbHoldFrames >= 3 && this.lastThumbDir !== 0);
                var interacting = gestureActive || this.interactionMode === 'animate';
                this.idleTime = interacting ? 0 : this.idleTime + dt;
                // ===== NEW: voice view transitions (reset / top / side), cancelled the moment you use a gesture =====
                if (gestureActive) {
                    this.viewTween = null;
                    this.holdPose = false;
                } else if (this.viewTween) {
                    var vt = this.viewTween;
                    var av = 1 - Math.exp(-dt * 6);
                    var viewDone = true;
                    if (vt.quat) {
                        m.quaternion.slerp(vt.quat, av);
                        if (m.quaternion.angleTo(vt.quat) > 0.002) viewDone = false; else m.quaternion.copy(vt.quat);
                    }
                    if (vt.pos) {
                        m.position.lerp(vt.pos, av);
                        if (m.position.distanceTo(vt.pos) > 0.5) viewDone = false; else m.position.copy(vt.pos);
                    }
                    if (vt.scale !== null) {
                        var cs = m.scale.x;
                        var ns = cs + (vt.scale - cs) * av;
                        if (Math.abs(vt.scale - cs) > 0.05) viewDone = false; else ns = vt.scale;
                        m.scale.set(ns, ns, ns);
                    }
                    if (viewDone) this.viewTween = null;
                }
                // ===== END NEW =====
                var rt = this.returnToOriginal;
                if (this.idleTime > rt.delay) {
                    var back = 1 - Math.exp(-dt * rt.speed);
                    if (rt.rotation && !this.holdPose && !this.viewTween && !this.isRotatingModel && this.rotPendingYaw === 0 && this.rotPendingPitch === 0) {
                        m.quaternion.slerp(new THREE.Quaternion(), back);
                    }
                    if (rt.position && !this.viewTween && !this.isModelTouched) {
                        var homeY = this.renderDiv.clientHeight * -0.45;
                        m.position.x += (0 - m.position.x) * back;
                        m.position.y += (homeY - m.position.y) * back;
                        m.position.z += (-1000 - m.position.z) * back;
                    }
                }
                // Scale: ease toward the target size
                if (this.scaleTarget !== null) {
                    var as = 1 - Math.exp(-dt * 14);
                    var cur = m.scale.x;
                    var next = cur + (this.scaleTarget - cur) * as;
                    if (Math.abs(this.scaleTarget - cur) < 0.05) {
                        next = this.scaleTarget;
                        this.scaleTarget = null;
                    }
                    m.scale.set(next, next, next);
                }
            }
        },
        // ===== NEW: EXPLODED VIEW (DECONSTRUCT MODE) =====
        {
            key: "_prepareExplode",
            // Runs when a .glb/.gltf finishes loading. For every sub-mesh it stores the original local position and the
            // normalized outward direction (mesh bounding-box center relative to the root model's center).
            value: function _prepareExplode(model) {
                this._clearExplode();
                if (!model) return;
                model.updateMatrixWorld(true);
                var rootBox = new THREE.Box3().setFromObject(model);
                if (rootBox.isEmpty()) return;
                var rootCenter = rootBox.getCenter(new THREE.Vector3());
                var rootSize = rootBox.getSize(new THREE.Vector3());
                var parts = [];
                var maxD = 0;
                var skinned = 0;
                model.traverse(function(o) {
                    if (!o.isMesh || !o.parent) return;
                    // Rigged (skinned) meshes follow their bones, so moving the mesh does nothing visible; skip them
                    if (o.isSkinnedMesh) { skinned++; return; }
                    var box = new THREE.Box3().setFromObject(o);
                    if (box.isEmpty()) return;
                    var center = box.getCenter(new THREE.Vector3());
                    var dirWorld = center.clone().sub(rootCenter);
                    var d = dirWorld.length();
                    if (d < 1e-4) { dirWorld.set(0, 1, 0); d = 0; } else { dirWorld.divideScalar(d); } // normalized outward direction
                    // Same direction expressed in the parent's local space (accounts for the model's 80x scale)
                    var p0 = o.parent.worldToLocal(center.clone());
                    var p1 = o.parent.worldToLocal(center.clone().add(dirWorld));
                    parts.push({
                        mesh: o, orig: o.position.clone(), dir: dirWorld, dirLocal: p1.sub(p0), d: d, mag: 0,
                        centerLocal: o.worldToLocal(center.clone()),            // part center in its own space (for screen position)
                        pull: new THREE.Vector3(),                                // extra offset when you pull the part out by hand
                        name: o.name || ("Part " + (parts.length + 1)),
                        verts: (o.geometry && o.geometry.attributes && o.geometry.attributes.position) ? o.geometry.attributes.position.count : 0,
                        label: null
                    });
                    if (d > maxD) maxD = d;
                });
                if (parts.length < 2) {
                    this.explodeBlockedReason = skinned > 0 ? "No separable parts (rigged model)" : "No separate parts to explode";
                    console.log("Explode: not available (" + parts.length + " movable parts, " + skinned + " skinned).");
                    return;
                }
                // Parts farther from the center travel farther, so the layout opens up instead of collapsing into a ball
                var baseDistance = rootSize.length() * 0.6;
                parts.forEach(function(part) {
                    part.mag = baseDistance * (0.45 + 0.55 * (maxD > 0 ? part.d / maxD : 0));
                });
                this.explodeParts = parts;
                console.log("Explode: ready with " + parts.length + " parts.");
            }
        },
        {
            key: "_clearExplode",
            value: function _clearExplode() {
                this.explodeParts.forEach(function(part) {
                    part.mesh.position.copy(part.orig);
                    if (part.label && part.label.parentNode) part.label.parentNode.removeChild(part.label);
                });
                this.explodeParts = [];
                this.pullPart = null;
                this.infoPart = null;
                this.explodeFactor = 0;
                this.explodeTarget = 0;
                this._appliedExplode = 0;
                this.explodeBlockedReason = '';
                this.explodeGestureStartGap = null;
                this.isExploding = false;
            }
        },
        {
            key: "_setExplode",
            // Voice: "explode" -> 1, "assemble" / "collapse" -> 0
            value: function _setExplode(target, prefix) {
                if (!this.pandaModel) return;
                if (this.explodeParts.length < 2) {
                    this._voiceDone(this.explodeBlockedReason || "No separate parts to explode", prefix);
                    return;
                }
                this.explodeTarget = target;
                this.explodeGestureStartGap = null; // re-baseline the two-palm gesture
                this._voiceDone(target > 0 ? "Exploded View" : "Assembled", prefix);
            }
        },
        {
            key: "_applyExplode",
            // Eases explodeFactor toward its target and moves every sub-mesh along its outward direction
            value: function _applyExplode(dt) {
                if (this.explodeParts.length < 2) return;
                dt = Math.min(dt, 0.05);
                var a = 1 - Math.exp(-dt * 6);
                var f = this.explodeFactor + (this.explodeTarget - this.explodeFactor) * a;
                if (Math.abs(this.explodeTarget - f) < 0.002) f = this.explodeTarget;
                this.explodeFactor = f;
                // Rewrite positions every frame while exploded (animations could otherwise overwrite them), plus once when collapsing to 0
                var settle = Math.exp(-dt * 4);
                if (f > 0 || this._appliedExplode > 0) {
                    for (var i = 0; i < this.explodeParts.length; i++) {
                        var part = this.explodeParts[i];
                        if (part === this.pullPart) {
                            // Keep the pinched part under your fingers
                            var cur = part.mesh.position.clone();
                            var wc = part.mesh.localToWorld(part.centerLocal.clone());
                            var shift = new THREE.Vector3(this.pullTargetWorld.x - wc.x, this.pullTargetWorld.y - wc.y, 0);
                            var wo = part.mesh.parent.localToWorld(cur.clone()).add(shift);
                            var np = part.mesh.parent.worldToLocal(wo);
                            part.pull.add(np.sub(cur).multiplyScalar(1 - Math.exp(-dt * 30)));
                        } else if (this.explodeTarget === 0) {
                            part.pull.multiplyScalar(settle); // pulled-out parts return when assembling
                        }
                        part.mesh.position.copy(part.orig).addScaledVector(part.dirLocal, part.mag * f).add(part.pull);
                    }
                }
                this._appliedExplode = f;
            }
        },
        // ===== END NEW =====
        // ===== NEW: HOLO-EXPLORER STYLE VISUALS + GESTURES =====
        {
            key: "_applyVideoFilter",
            value: function _applyVideoFilter() {
                if (!this.videoElement) return;
                var b = (0.25 + (this.videoDim / 100) * 0.75).toFixed(2);
                this.videoElement.style.filter = this.videoBW
                    ? 'brightness(' + b + ') contrast(1.15) grayscale(1)'
                    : 'brightness(' + b + ') contrast(1.15) saturate(0.55) sepia(0.35) hue-rotate(155deg)';
            }
        },
        {
            key: "_toggleLabels",
            value: function _toggleLabels() {
                this.labelsOn = !this.labelsOn;
                var btn = document.getElementById('ctl-labels');
                if (btn) btn.textContent = 'Labels ' + (this.labelsOn ? 'ON' : 'OFF');
                this._showVoiceStatus("Labels " + (this.labelsOn ? "On" : "Off"), "");
            }
        },
        {
            key: "_drawHandRings",
            // Concentric HUD rings on the palm and an orbiting band on the wrist. Cyan normally, red while pinching.
            value: function _drawHandRings(handIndex, pts, lineGroup) {
                var hand = this.hands[handIndex];
                var ids = [0, 5, 9, 13, 17];
                var cx = 0, cy = 0;
                for (var i = 0; i < ids.length; i++) { cx += pts[ids[i]].x; cy += pts[ids[i]].y; }
                cx /= ids.length; cy /= ids.length;
                var wrist = pts[0], mid = pts[9];
                var size = Math.max(30, Math.hypot(mid.x - wrist.x, mid.y - wrist.y));
                var R = size * 0.95;
                if (!hand.palmCenter) hand.palmCenter = new THREE.Vector2();
                hand.palmCenter.set(cx, cy);
                hand.twistAngle = Math.atan2(mid.y - wrist.y, mid.x - wrist.x); // used by the fist-twist gesture
                if (!this.ringGeo) {
                    this.ringGeo = new THREE.RingGeometry(0.95, 1, 64);
                    this.arcGeo = new THREE.RingGeometry(0.86, 1, 48, 1, 0, Math.PI * 1.45);
                    this.dotGeo = new THREE.CircleGeometry(1, 20);
                    this.ringGeo.userData.shared = this.arcGeo.userData.shared = this.dotGeo.userData.shared = true;
                    var mk = function(color) {
                        return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
                    };
                    this.ringMats = { cyan: mk(0x35d0ff), red: mk(0xff3b4d) };
                }
                var mat = hand.isPinching ? this.ringMats.red : this.ringMats.cyan;
                var t = this.clock.elapsedTime;
                var add = function(geo, x, y, sx, sy, rot) {
                    var m = new THREE.Mesh(geo, mat);
                    m.position.set(x, y, 1.1);
                    m.scale.set(sx, sy, 1);
                    m.rotation.z = rot || 0;
                    lineGroup.add(m);
                };
                // Palm: outer ring, rotating arc, inner ring, core dot, orbiting bead
                add(this.ringGeo, cx, cy, R, R);
                add(this.arcGeo, cx, cy, R * 0.78, R * 0.78, t * 1.3);
                add(this.ringGeo, cx, cy, R * 0.5, R * 0.5);
                add(this.dotGeo, cx, cy, R * 0.09, R * 0.09);
                add(this.dotGeo, cx + Math.cos(-t * 2.2) * R * 0.78, cy + Math.sin(-t * 2.2) * R * 0.78, R * 0.06, R * 0.06);
                // Wrist: two flattened bands around the forearm and a bead orbiting them
                var fx = (wrist.x - mid.x) / size, fy = (wrist.y - mid.y) / size;
                var ang = Math.atan2(fy, fx);
                var wx = wrist.x + fx * R * 0.42, wy = wrist.y + fy * R * 0.42;
                add(this.ringGeo, wx, wy, R * 0.16, R * 0.62, ang);
                add(this.ringGeo, wx + fx * R * 0.26, wy + fy * R * 0.26, R * 0.12, R * 0.5, ang);
                var u = t * 3;
                var lx = Math.cos(u) * R * 0.16, ly = Math.sin(u) * R * 0.62;
                add(this.dotGeo, wx + lx * Math.cos(ang) - ly * Math.sin(ang), wy + lx * Math.sin(ang) + ly * Math.cos(ang), R * 0.05, R * 0.05);
            }
        },
        {
            key: "_updateHoloCore",
            // Bright pulsing core at the middle of the model, like the glowing center in the reference
            value: function _updateHoloCore(rc, glow) {
                var m = this.pandaModel;
                if (!this.showCore || !m || (m.userData && m.userData.imageModel)) {
                    if (this.holoCore) this.holoCore.visible = false;
                    return;
                }
                if (!this.holoCore) {
                    var c = document.createElement('canvas');
                    c.width = c.height = 128;
                    var g = c.getContext('2d');
                    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
                    grad.addColorStop(0, 'rgba(255,255,255,1)');
                    grad.addColorStop(0.18, 'rgba(190,240,255,0.85)');
                    grad.addColorStop(0.5, 'rgba(60,190,255,0.25)');
                    grad.addColorStop(1, 'rgba(0,120,255,0)');
                    g.fillStyle = grad;
                    g.fillRect(0, 0, 128, 128);
                    this.holoCore = new THREE.Sprite(new THREE.SpriteMaterial({
                        map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
                    }));
                    this.scene.add(this.holoCore);
                }
                var pulse = 0.85 + 0.15 * Math.sin(this.clock.elapsedTime * 2.4);
                var sz = rc.r * 1.5 * pulse * (1 + glow * 0.25) * (m.scale.x / rc.sc);
                this.holoCore.visible = true;
                this.holoCore.position.set(rc.cx + (m.position.x - rc.px), rc.cy + (m.position.y - rc.py), m.position.z + 30);
                this.holoCore.scale.set(sz, sz, 1);
                this.holoCore.material.opacity = 0.55 + 0.3 * glow;
            }
        },
        {
            key: "_detectTwistAndClap",
            // Fist twisted counter-clockwise = explode (clockwise = assemble). Clap = assemble.
            value: function _detectTwistAndClap() {
                var now = performance.now();
                for (var i = 0; i < this.hands.length; i++) {
                    var h = this.hands[i];
                    if (h.landmarks && h.isFist && this.lastThumbDir === 0 && typeof h.twistAngle === 'number') {
                        if (!h.twistActive) {
                            h.twistActive = true; h.twistPrev = h.twistAngle; h.twistAcc = 0;
                        } else {
                            var d = h.twistAngle - h.twistPrev;
                            while (d > Math.PI) d -= 2 * Math.PI;
                            while (d < -Math.PI) d += 2 * Math.PI;
                            h.twistPrev = h.twistAngle;
                            h.twistAcc = h.twistAcc * 0.98 + d;
                            if (now - this.lastTwistFire > 1200 && Math.abs(h.twistAcc) > 0.85) {
                                this.lastTwistFire = now;
                                this._setExplode(h.twistAcc > 0 ? 1 : 0, "Gesture: ");
                                h.twistAcc = 0;
                            }
                        }
                    } else {
                        h.twistActive = false; h.twistAcc = 0;
                    }
                }
                var h0 = this.hands[0], h1 = this.hands[1];
                if (h0 && h1 && h0.landmarks && h1.landmarks && h0.palmCenter && h1.palmCenter) {
                    var vw = this.renderDiv.clientWidth || window.innerWidth;
                    var gap = Math.hypot(h0.palmCenter.x - h1.palmCenter.x, h0.palmCenter.y - h1.palmCenter.y) / vw;
                    this.gapHistory.push({ t: now, g: gap });
                    while (this.gapHistory.length && now - this.gapHistory[0].t > 600) this.gapHistory.shift();
                    var maxGap = 0;
                    for (var j = 0; j < this.gapHistory.length; j++) maxGap = Math.max(maxGap, this.gapHistory[j].g);
                    // Hands were apart and slammed together within 0.6 s = clap
                    if (gap < 0.13 && maxGap > 0.33 && now - this.lastClapFire > 1200 && (this.explodeTarget > 0 || this.explodeFactor > 0.05)) {
                        this.lastClapFire = now;
                        this.gapHistory.length = 0;
                        this._setExplode(0, "Gesture: ");
                    }
                } else {
                    this.gapHistory.length = 0;
                }
            }
        },
        {
            key: "_tryGrabPart",
            // While exploded: pinching close to a single part grabs just that part so you can pull it out
            value: function _tryGrabPart(px, py, handIdx) {
                if (this.explodeFactor < 0.25 || this.explodeParts.length < 2) return false;
                var best = null, bestD = 1e9, bestC = null;
                for (var i = 0; i < this.explodeParts.length; i++) {
                    var part = this.explodeParts[i];
                    var wc = part.mesh.localToWorld(part.centerLocal.clone());
                    var d = Math.hypot(wc.x - px, wc.y - py);
                    if (d < bestD) { bestD = d; best = part; bestC = wc; }
                }
                if (!best || bestD > 110) return false;
                this.pullPart = best;
                this.isModelTouched = true;
                this.interactionMode = 'drag';
                this.grabbingHandIndex = handIdx;
                this.pickedUpModel = null;
                this.dragTarget = null;
                this.pullOffset.set(bestC.x - px, bestC.y - py);
                this.pullStartPinch.set(px, py);
                this.pullStartTime = performance.now();
                this.pullTargetWorld.set(bestC.x, bestC.y, 0);
                this.infoPart = null;
                this.sfx.start('drag');
                if (this.instructionTextElement) this.instructionTextElement.innerText = "Part grabbed. Pull it out, or hold still for info";
                return true;
            }
        },
        {
            key: "_updatePartPull",
            value: function _updatePartPull(px, py) {
                var moved = Math.hypot(px - this.pullStartPinch.x, py - this.pullStartPinch.y);
                if (moved > 18) {
                    this.pullStartPinch.set(px, py);
                    this.pullStartTime = performance.now();
                    this.infoPart = null;
                } else if (performance.now() - this.pullStartTime > 700) {
                    this.infoPart = this.pullPart; // held still: show info
                }
                this.pullTargetWorld.set(px + this.pullOffset.x, py + this.pullOffset.y, 0);
            }
        },
        {
            key: "_updateLabels",
            value: function _updateLabels() {
                var any = this.labelsOn || this.infoPart;
                if (!any && !this._labelsShown) return;
                this._labelsShown = !!any;
                if (!this.labelLayer) {
                    this.labelLayer = document.createElement('div');
                    this.labelLayer.id = 'part-labels';
                    this.renderDiv.appendChild(this.labelLayer);
                }
                var vw = this.renderDiv.clientWidth, vh = this.renderDiv.clientHeight;
                for (var i = 0; i < this.explodeParts.length; i++) {
                    var part = this.explodeParts[i];
                    var isInfo = part === this.infoPart;
                    var want = isInfo || (this.labelsOn && this.explodeFactor > 0.3 && i < 60);
                    if (!want) {
                        if (part.label) part.label.style.display = 'none';
                        continue;
                    }
                    if (!part.label) {
                        part.label = document.createElement('div');
                        part.label.className = 'part-label';
                        this.labelLayer.appendChild(part.label);
                    }
                    var wc = part.mesh.localToWorld(part.centerLocal.clone());
                    part.label.style.display = 'block';
                    part.label.style.left = (wc.x + vw / 2) + 'px';
                    part.label.style.top = (vh / 2 - wc.y) + 'px';
                    part.label.textContent = isInfo ? part.name + " \u00b7 " + part.verts + " vertices" : part.name;
                    part.label.classList.toggle('info', isInfo);
                }
            }
        },
        // ===== END NEW =====
        // ===== NEW: HAND-ONLY DETECTION (rejects shoulders / body, stable hand slots) =====
        {
            key: "_looksLikeHand",
            // Anatomy + confidence check on one detection. Rejects things that are not a hand.
            value: function _looksLikeHand(lm, score, vw, vh) {
                if (!lm || lm.length < 21 || !vw || !vh) return false;
                if (score < 0.75) return false; // handedness confidence of the detector
                var px = function(i) { return { x: lm[i].x * vw, y: lm[i].y * vh }; };
                var dist = function(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
                var palm = dist(px(0), px(9)); // wrist to middle-finger knuckle
                var minDim = Math.min(vw, vh);
                if (palm < minDim * 0.03 || palm > minDim * 0.6) return false; // far too small or too big to be a hand
                var widthRatio = dist(px(5), px(17)) / palm; // knuckle width vs palm length
                if (widthRatio < 0.15 || widthRatio > 1.8) return false;
                var middleLen = dist(px(9), px(12)) / palm;
                if (middleLen < 0.2 || middleLen > 2.2) return false;
                var indexLen = dist(px(5), px(8)) / palm;
                if (indexLen < 0.15 || indexLen > 2.2) return false;
                var core = [0, 5, 9, 13, 17];
                for (var i = 0; i < core.length; i++) { // palm must be (almost) inside the frame
                    var p = lm[core[i]];
                    if (p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) return false;
                }
                return true;
            }
        },
        {
            key: "_assignHands",
            // Filters detections to real hands, keeps each hand in the same slot frame to frame (nearest match),
            // and only accepts a NEW hand after it has been seen in 3 consecutive frames.
            value: function _assignHands(results) {
                var vw = this.videoElement.videoWidth, vh = this.videoElement.videoHeight;
                var handed = results.handedness || results.handednesses || [];
                var lms = results.landmarks || [];
                var dets = [];
                for (var i = 0; i < lms.length; i++) {
                    var score = (handed[i] && handed[i][0] && handed[i][0].score) || 0;
                    if (!this._looksLikeHand(lms[i], score, vw, vh)) continue;
                    dets.push({ lm: lms[i], center: { x: lms[i][9].x, y: lms[i][9].y }, used: false });
                }
                var dist = function(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
                var assigned = [null, null];
                // 1) Hands we are already tracking keep their slot
                for (var s = 0; s < this.hands.length; s++) {
                    var h = this.hands[s];
                    if (!h.landmarks || !h.center) continue;
                    var best = -1, bestD = 0.35;
                    for (var k = 0; k < dets.length; k++) {
                        if (dets[k].used) continue;
                        var dd = dist(h.center, dets[k].center);
                        if (dd < bestD) { bestD = dd; best = k; }
                    }
                    if (best >= 0) { dets[best].used = true; assigned[s] = dets[best]; }
                }
                // 2) New hands: must persist for 3 frames before they count
                var newPending = [];
                var oldPending = this.pendingHands || [];
                for (var n = 0; n < dets.length; n++) {
                    if (dets[n].used) continue;
                    var frames = 1;
                    for (var q = 0; q < oldPending.length; q++) {
                        if (dist(oldPending[q].center, dets[n].center) < 0.18) { frames = oldPending[q].frames + 1; break; }
                    }
                    var freeSlot = -1;
                    for (var f = 0; f < this.hands.length; f++) {
                        if (!assigned[f] && !this.hands[f].landmarks) { freeSlot = f; break; }
                    }
                    if (frames >= 3 && freeSlot >= 0) {
                        dets[n].used = true;
                        assigned[freeSlot] = dets[n];
                    } else {
                        newPending.push({ center: dets[n].center, frames: frames });
                    }
                }
                this.pendingHands = newPending;
                return assigned;
            }
        },
        // ===== END NEW =====
        {
            key: "_playAnimation",
            value: function _playAnimation(name) {
                if (!this.animationActions[name]) {
                    console.warn('Animation "'.concat(name, '" not found.'));
                    return;
                }
                var newAction = this.animationActions[name];
                if (this.currentAction === newAction && newAction.isRunning()) {
                    console.log('Animation "'.concat(name, '" is already playing.'));
                    return; // Already playing this animation
                }
                if (this.currentAction) {
                    this.currentAction.fadeOut(0.5); // Fade out current animation over 0.5 seconds
                }
                newAction.reset().fadeIn(0.5).play(); // Reset, fade in and play new animation
                this.currentAction = newAction;
                console.log("Playing animation: ".concat(name));
                this._updateButtonStyles(name);
            }
        },
        {
            key: "_updateButtonStyles",
            value: function _updateButtonStyles(activeAnimationName) {
                var buttons = this.animationButtonsContainer.children;
                for(var i = 0; i < buttons.length; i++){
                    var button = buttons[i];
                    var isActive = button.innerText === activeAnimationName;
                    button.style.backgroundColor = isActive ? '#00b8d4' : 'rgba(10, 18, 36, 0.62)'; // Blue if active, light grey if not
                    button.style.color = isActive ? '#04060c' : '#d8e6f5';
                    button.style.fontWeight = isActive ? 'bold' : 'normal';
                    // Active button has its shadow "pressed"
                    button.style.boxShadow = isActive ? '0 0 6px rgba(0, 229, 255, 0.55)' : '0 0 12px rgba(0, 229, 255, 0.22)';
                }
            }
        },
        {
            key: "_setInteractionMode",
            value: function _setInteractionMode(mode) {
            if (mode === 'animate' && this.interactionMode === 'animate') {
    mode = 'drag';
}
                var _this = this;
                if (this.interactionMode === mode) return; // No change
                console.log("Setting interaction mode to: ".concat(mode));
                this.interactionMode = mode;
                // If currently grabbing, release the model
                if (this.grabbingHandIndex !== -1 && this.pickedUpModel) {
                    console.log("Interaction mode changed while grabbing. Releasing model from hand ".concat(this.grabbingHandIndex, "."));
                    this.grabbingHandIndex = -1;
                    this.pickedUpModel = null;
                    this.rotateLastHandX = null;
                    this.scaleInitialPinchDistance = null; // Reset scaling variables
                    this.scaleInitialModelScale = null;
                // if (this.grabMarker && this.pandaModel) this.grabMarker.visible = true; // Grab marker removed
                }
                this._updateHandMaterialsForMode(mode); // Update hand colors for new mode
                this._updateInteractionModeButtonStyles();
                // Show/hide animation buttons container based on mode
                if (this.animationButtonsContainer) {
                    if (mode === 'animate') {
                        this.animationButtonsContainer.style.display = 'flex';
                        requestAnimationFrame(function() {
                            _this.animationButtonsContainer.style.opacity = '1';
                        });
                    } else {
                        this.animationButtonsContainer.style.opacity = '0';
                        // Wait for transition to complete before setting display to none
                        setTimeout(function() {
                            if (_this.interactionMode !== 'animate') {
                                _this.animationButtonsContainer.style.display = 'none';
                            }
                        }, 300); // Corresponds to transition duration
                    }
                }
                this._updateInstructionText(); // Update instruction text when mode changes
            }
        },
        {
            key: "_updateInstructionText",
            value: function _updateInstructionText() {
                if (this.instructionTextElement) {
                    var instruction = this.interactionModeInstructions[this.interactionMode] || "Use hand gestures to interact.";
                    this.instructionTextElement.innerText = instruction;
                    // The instruction text should always be 10px from the bottom.
                    // The animation buttons are positioned from the top-left and should not affect this.
                    this.instructionTextElement.style.bottom = '10px'; // Decreased bottom margin
                }
            }
        },
        {
            key: "_updateHandMaterialsForMode",
            value: function _updateHandMaterialsForMode(mode) {
                var modeConfig = this.interactionModeColors[mode];
                var colorToSet = modeConfig ? modeConfig.hand : new THREE.Color(0x00ccff); // Fallback color
                if (this.fingertipMaterialHand1) {
                    this.fingertipMaterialHand1.color.set(colorToSet);
                }
                if (this.fingertipMaterialHand2) {
                    this.fingertipMaterialHand2.color.set(colorToSet);
                }
                if (this.handLineMaterial) this.handLineMaterial.color.set(colorToSet);
                if (this.handLineGlowMaterial) this.handLineGlowMaterial.color.set(colorToSet);
            }
        },
        {
            key: "_updateInteractionModeButtonStyles",
            value: function _updateInteractionModeButtonStyles() {
                var _this = this;
                for(var modeKey in this.interactionModeButtons){
                    var button = this.interactionModeButtons[modeKey];
                    var modeConfig = this.interactionModeColors[modeKey];
                    var fallbackColor = '#6c757d';
                    var fallbackTextColor = 'white';
                    if (modeKey === this.interactionMode) {
                        button.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // All buttons have black border
                        if (modeConfig) {
                            button.style.backgroundColor = modeConfig.base;
                            button.style.color = modeConfig.text;
                        } else {
                            button.style.backgroundColor = fallbackColor;
                            button.style.color = fallbackTextColor;
                        }
                        button.style.fontWeight = 'bold'; // Already bold from initial setup, but ensure it stays
                        button.style.boxShadow = '0 0 6px rgba(0, 229, 255, 0.55)'; // "Pressed" shadow for active button
                    } else {
                        button.style.backgroundColor = 'rgba(10, 18, 36, 0.62)'; // More opaque transparent white background
                        button.style.border = '1px solid rgba(0, 229, 255, 0.45)'; // Black border for inactive
                        if (modeConfig) {
                            button.style.color = modeConfig.base; // Neon text color
                        } else {
                            button.style.color = fallbackColor; // Fallback text color for inactive
                        }
                        button.style.fontWeight = 'bold'; // Always bold
                        button.style.boxShadow = '0 0 12px rgba(0, 229, 255, 0.22)'; // Default shadow for inactive
                    }
                }
                // Explicitly set display for animationButtonsContainer based on current mode
                // This ensures it's correct even on initial load if default mode isn't 'animate'
                if (this.animationButtonsContainer) {
                    if (this.interactionMode === 'animate') {
                        this.animationButtonsContainer.style.display = 'flex';
                        requestAnimationFrame(function() {
                            _this.animationButtonsContainer.style.opacity = '1';
                        });
                    } else {
                        this.animationButtonsContainer.style.opacity = '0';
                        this.animationButtonsContainer.style.display = 'none'; // Set display none immediately if not animate
                    }
                }
                this._updateInstructionText(); // Also call here to adjust position if animation buttons are shown/hidden
            }
        },
        {
            key: "_setupDragAndDrop",
            value: function _setupDragAndDrop() {
                var _this = this;
                this.renderDiv.addEventListener('dragover', function(event) {
                    event.preventDefault(); // Prevent default behavior to allow drop
                    event.dataTransfer.dropEffect = 'copy'; // Show a copy icon
                    _this.renderDiv.style.border = '2px dashed #00e5ff'; // Visual feedback
                });
                this.renderDiv.addEventListener('dragleave', function(event) {
                    _this.renderDiv.style.border = 'none'; // Remove visual feedback
                });
                this.renderDiv.addEventListener('drop', function(event) {
                    event.preventDefault();
                    _this.renderDiv.style.border = 'none'; // Remove visual feedback
                    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
                        var file = event.dataTransfer.files[0];
                        var fileName = file.name.toLowerCase();
                        var fileType = file.type.toLowerCase();
                        if (fileType.indexOf('image/') === 0 || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(fileName)) {
                            _this._loadImageAsModel(file);
                        } else if (fileName.endsWith('.gltf') || fileName.endsWith('.glb') || fileType === 'model/gltf+json' || fileType === 'model/gltf-binary') {
                            console.log("GLTF file dropped: ".concat(file.name), file);
                            // Next step: Process and load this file.
                            _this._loadDroppedModel(file);
                        } else {
                            console.warn('Dropped file is not a recognized GLTF format:', file.name, file.type);
                            _this._showStatusScreen('"'.concat(file.name, '" is not a GLTF model.'), 'orange', false);
                            setTimeout(function() {
                                if (_this.gameOverContainer.style.display === 'block' && _this.gameOverText.innerText.includes(file.name)) {
                                    _this.gameOverContainer.style.display = 'none';
                                }
                            }, 3000);
                        }
                        event.dataTransfer.clearData();
                    }
                });
            }
        },
        {
            key: "_loadDroppedModel",
            value: function _loadDroppedModel(file) {
                var _this = this;
                console.log("Processing dropped model:", file.name, file.type);
                var reader = new FileReader();
                reader.onload = function(e) {
                    // Pass file.type as well, it might be useful for _parseAndLoadGltf context
                    _this._parseAndLoadGltf(e.target.result, file.name, file.type);
                };
                reader.onerror = function(error) {
                    console.error("FileReader error for ".concat(file.name, ":"), error);
                    _this._showError("Error reading file ".concat(file.name, "."));
                    // Ensure loading message is hidden if it was shown by this function
                    if (_this.gameOverContainer.style.display === 'block' && _this.gameOverText.innerText.startsWith('Loading "'.concat(file.name, '"'))) {
                        _this.gameOverContainer.style.display = 'none';
                    }
                };
                var fileNameLower = file.name.toLowerCase();
                var fileTypeLower = file.type ? file.type.toLowerCase() : '';
                if (fileNameLower.endsWith('.glb') || fileTypeLower === 'model/gltf-binary') {
                    console.log("Reading ".concat(file.name, " as ArrayBuffer."));
                    reader.readAsArrayBuffer(file);
                } else if (fileNameLower.endsWith('.gltf') || fileTypeLower === 'model/gltf+json') {
                    console.log("Reading ".concat(file.name, " as text."));
                    reader.readAsText(file);
                } else {
                    var message = file.type ? "Unsupported file type: ".concat(file.type) : 'Cannot determine file type.';
                    console.warn("Unknown file format for GLTF loader: ".concat(file.name, ", Type: ").concat(file.type));
                    this._showError("".concat(message, " for ").concat(file.name, ". Please drop a .gltf or .glb file."));
                    // Ensure loading message is hidden
                    if (this.gameOverContainer.style.display === 'block' && this.gameOverText.innerText.startsWith('Loading "'.concat(file.name, '"'))) {
                        this.gameOverContainer.style.display = 'none';
                    }
                }
            }
        },
        {
            key: "_parseAndLoadGltf",
            value: function _parseAndLoadGltf(content, fileName, fileType) {
                var _this = this;
                var loader = new GLTFLoader(); // GLTFLoader is already imported at the top
                try {
                    // The 'path' argument is for resolving relative paths for external resources like .bin or textures.
                    // For a single file drop, this is typically empty. If it's a .gltf with external files,
                    // those files would need to be handled separately (e.g., by being dropped together and identified).
                    // This setup works best for self-contained .glb files or .gltf files using data URIs.
                    loader.parse(content, '', function(gltf) {
                        console.log("Successfully parsed GLTF model: ".concat(fileName), gltf);
                        // 1. If a previous model exists, remove it and clean up its animations
                        _this._restoreVisuals(); // NEW: undo X-ray / wireframe on the old model before replacing it
                        _this._clearExplode(); // NEW
                        _this.viewTween = null; _this.holdPose = false; // NEW
                        if (_this.pandaModel) {
                            _this.scene.remove(_this.pandaModel);
                            // Consider disposing geometry/materials of this.pandaModel here for memory management in a larger app
                            console.log("Removed previous model from scene.");
                            if (_this.animationMixer) {
                                _this.animationMixer.stopAllAction();
                                _this.currentAction = null;
                            }
                            // Clear out old animation buttons
                            while(_this.animationButtonsContainer.firstChild){
                                _this.animationButtonsContainer.removeChild(_this.animationButtonsContainer.firstChild);
                            }
                            _this.animationActions = {};
                            _this.animationClips = [];
                        }
                        // 2. Set the new model as the current model
                        _this.pandaModel = gltf.scene;
                        // 3. Scale and position the new model
                        var scale = 80;
                        _this.pandaModel.scale.set(scale, scale, scale);
                        var sceneHeight = _this.renderDiv.clientHeight;
                        _this.pandaModel.position.set(0, sceneHeight * -0.45, -1000);
                        // 4. Add the new model to the scene
                        _this.scene.add(_this.pandaModel);
                                            _this._applyHologram(_this.pandaModel);
                                            _this._prepareExplode(_this.pandaModel); // NEW: store each sub-mesh's origin + outward direction
                        console.log('Added new model "'.concat(fileName, '" to scene.'));
                        // 5. Setup animations for the new model
                        _this.animationMixer = new THREE.AnimationMixer(_this.pandaModel);
                        _this.animationClips = gltf.animations;
                        _this.animationActions = {}; // Ensure it's clean for new actions
                        if (_this.animationClips && _this.animationClips.length) {
                            _this.animationClips.forEach(function(clip, index) {
                                var action = _this.animationMixer.clipAction(clip);
                                var actionName = clip.name || "Animation ".concat(index + 1);
                                _this.animationActions[actionName] = action;
                                var button = document.createElement('button');
                                button.innerText = actionName;
                                button.style.padding = '5px 10px';
                                button.style.fontSize = '13px';
                                button.style.backgroundColor = 'rgba(10, 18, 36, 0.62)';
                                button.style.color = '#d8e6f5';
                                button.style.border = '1px solid rgba(0, 229, 255, 0.45)';
                                button.style.borderRadius = '4px';
                                button.style.cursor = 'pointer';
                                button.style.transition = 'background-color 0.2s ease, box-shadow 0.2s ease';
                                button.style.boxShadow = '0 0 12px rgba(0, 229, 255, 0.22)';
                                button.addEventListener('click', function() {
                                    return _this._playAnimation(actionName);
                                });
                                _this.animationButtonsContainer.appendChild(button);
                            });
                            var defaultActionName = Object.keys(_this.animationActions)[0];
                            var idleActionKey = Object.keys(_this.animationActions).find(function(name) {
                                return name.toLowerCase().includes('idle');
                            });
                            if (idleActionKey) {
                                defaultActionName = idleActionKey;
                            }
                            if (defaultActionName && _this.animationActions[defaultActionName]) {
                                _this.currentAction = _this.animationActions[defaultActionName];
                                _this.currentAction.reset().play();
                                _this._updateButtonStyles(defaultActionName);
                            } else {
                                _this.currentAction = null;
                            }
                        } else {
                            console.log('New model "'.concat(fileName, '" has no embedded animations.'));
                            _this.currentAction = null;
                        }
                        // 6. Reset interaction states
                        _this.grabbingHandIndex = -1;
                        _this.pickedUpModel = null;
                        _this.rotateLastHandX = null;
                        _this.scaleInitialPinchDistance = null;
                        _this.scaleInitialModelScale = null;
                        _this.animationControlHandIndex = -1;
                        _this.animationControlInitialPinchY = null;
                        // This will ensure animation buttons are shown/hidden correctly based on current mode
                        _this._updateInteractionModeButtonStyles();
                        _this.loadedDroppedModelData = null; // Clear the temp storage
                    }, function(error) {
                        console.error("Error parsing GLTF model ".concat(fileName, ":"), error);
                        _this._showError('Failed to parse "'.concat(fileName, '". Model might be corrupt or unsupported. Check console.'));
                    });
                } catch (e) {
                    // This catch is for synchronous errors during loader.parse() setup, though most errors are async.
                    console.error("Critical error during GLTF parsing setup for ".concat(fileName, ":"), e);
                    this._showError('Error setting up parser for "'.concat(fileName, '".'));
                }
            }
        }
    ]);
    return Game;
}();