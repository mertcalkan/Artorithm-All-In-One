// Enhanced Tone.js Sound Manager for Exercise Tracking - Major Chords
import * as Tone from 'tone';

export class AudioManager {
    constructor() {
        this.isInitialized = false;
        this.lastSelectedChord = null; // Store the last chord used for start sound
        this.isAscendingNext = true; // Track whether next victory sound should be ascending
        
        // Initialize Tone.js components
        this.synth = null;
        this.polySynth = null;
        this.filterSynth = null;
        this.brightSynth = null; // New brighter synth for success sounds
        
        this._initializeTone();
    }

    async _initializeTone() {
        try {
            // Create warmer synthesizers with softer waveforms
            this.synth = new Tone.Synth({
                oscillator: {
                    type: "sine" // Much warmer than square
                },
                envelope: {
                    attack: 0.05,  // Slightly slower attack for warmth
                    decay: 0.3,    // Longer decay
                    sustain: 0.4,  // Lower sustain for gentleness
                    release: 0.4   // Longer release for smoothness
                }
            }).toDestination();

            this.polySynth = new Tone.PolySynth(Tone.Synth, {
                oscillator: {
                    type: "triangle" // Warmest waveform
                },
                envelope: {
                    attack: 0.01,   // Gentle attack
                    decay: 0.05,    // Longer decay
                    sustain: 0.1,  // Soft sustain
                    release: 0.0   // Smooth release
                }
            }).toDestination();

            // Create a much smoother filtered synth for bass notes
            this.filterSynth = new Tone.Synth({
                oscillator: {
                    type: "sine" // Warm sine wave for bass
                },
                envelope: {
                    attack: 0.2,  // Slower attack to avoid clicks
                    decay: 0.2,    // Moderate decay
                    sustain: 1.0,  // Higher sustain for smoothness
                    release: 1.0   // Longer release for smooth fade
                }
            });

            // Create a bright, cheerful synth for success sounds
            this.brightSynth = new Tone.Synth({
                oscillator: {
                    type: "triangle" // Brighter than sine, warmer than square
                },
                envelope: {
                    attack: 0.01,   // Very fast attack for brightness
                    decay: 0.1,     // Quick decay
                    sustain: 0.3,   // Moderate sustain
                    release: 0.2    // Quick release for snappy sound
                }
            }).toDestination();

            // Create a gentle signal chain for the bass
            const filter = new Tone.Filter(80, "lowpass").toDestination(); // Higher cutoff to avoid muddiness
            const compressor = new Tone.Compressor(-18, 4); // Add compression to control dynamics
            
            // Chain: filterSynth -> compressor -> filter -> destination
            this.filterSynth.chain(compressor, filter);

            this.isInitialized = true;
            console.log("Tone.js initialized successfully with smooth bass settings.");
        } catch (e) {
            console.error("Error initializing Tone.js:", e);
        }
    }

    // Resume audio context after user interaction (required by many browsers)
    async resumeContext() {
        if (Tone.context.state !== 'running') {
            try {
                await Tone.start();
                console.log("Tone.js context started successfully.");
            } catch (e) {
                console.error("Error starting Tone.js context:", e);
            }
        }
    }

    // Play nostalgic retro chiptune sound for exercise start
    playStartBeep() {
        if (!this.isInitialized) return;
        
        try {
            this._playRetroStartSound();
        } catch (e) {
            console.error("Error playing start sound:", e);
        }
    }

    // Play nostalgic warm chord for exercise start
    _playRetroStartSound() {
        if (!this.isInitialized || !this.polySynth || !this.filterSynth) return;
        
        try {
            const chordOptions = [
                // C major - classic, stable, uplifting
                { 
                    name: 'C', 
                    notes: ['C3', 'G3'], 
                    arpeggio: ['C3', 'E3', 'G3', 'C4', 'E4', 'G4'],
                    shortArpeggio: ['C4', 'E4', 'G4', 'C5', 'E5'] // Brighter, shorter version
                },
                
                // G major - bright, confident, energetic
                { 
                    name: 'G', 
                    notes: ['G3', 'D4'],
                    arpeggio: ['G3', 'B3', 'D4', 'G4', 'B4', 'D5'],
                    shortArpeggio: ['G4', 'B4', 'D5', 'G5', 'B5'] // Brighter, shorter version
                },
                
                // D major - bright, cheerful, optimistic
                { 
                    name: 'D', 
                    notes: ['D3', 'A3'],
                    arpeggio: ['D3', 'F#3', 'A3', 'D4', 'F#4', 'A4'],
                    shortArpeggio: ['D4', 'F#4', 'A4', 'D5', 'F#5'] // Brighter, shorter version
                },
                
                // A major - warm, bright, triumphant
                { 
                    name: 'A', 
                    notes: ['A3', 'E4'],
                    arpeggio: ['A3', 'C#4', 'E4', 'A4', 'C#5', 'E5'],
                    shortArpeggio: ['A4', 'C#5', 'E5', 'A5', 'C#6'] // Brighter, shorter version
                },
                
                // F major - warm, uplifting, gentle
                { 
                    name: 'F', 
                    notes: ['F3', 'C4'],
                    arpeggio: ['F3', 'A3', 'C4', 'F4', 'A4', 'C5'],
                    shortArpeggio: ['F4', 'A4', 'C5', 'F5', 'A5'] // Brighter, shorter version
                },
                
                // E major - bright, powerful, inspiring
                { 
                    name: 'E', 
                    notes: ['E3', 'B3'],
                    arpeggio: ['E3', 'G#3', 'B3', 'E4', 'G#4', 'B4'],
                    shortArpeggio: ['E4', 'G#4', 'B4', 'E5', 'G#5'] // Brighter, shorter version
                }
            ];
            
            // Randomly select a chord
            const selectedChord = chordOptions[Math.floor(Math.random() * chordOptions.length)];
            this.lastSelectedChord = selectedChord; // Store for celebration sound
            
            const now = Tone.now();
            const chordDuration = 0.8; // Longer duration for warmth
            
            // Play the chord with the polySynth (sine waves)
            this.polySynth.triggerAttackRelease(selectedChord.notes, chordDuration, now);
            
            console.log(`Playing smooth start chord: ${selectedChord.name} major`);
        } catch (e) {
            console.error("Error playing retro start sound:", e);
        }
    }

    // Play a Mario-style celebration sound for exercise completion
    playCelebrationSound() {
        if (!this.isInitialized) return;
        
        try {
            this._playRetroVictorySound();
        } catch (e) {
            console.error("Error playing celebration sound:", e);
        }
    }

    // Play fast, bright, cheerful victory fanfare using the same key as start chord
    _playRetroVictorySound() {
        if (!this.isInitialized || !this.brightSynth) return;
        
        try {
            // Use the same key as the start chord, or default to C major
            let arpeggio = ['C4', 'E4', 'G4', 'C5', 'E5']; // Shorter, brighter default
            let chordName = 'C';
            
            if (this.lastSelectedChord && this.lastSelectedChord.shortArpeggio) {
                arpeggio = this.lastSelectedChord.shortArpeggio;
                chordName = this.lastSelectedChord.name;
            }
            
            // Alternate between ascending and descending
            const playSequence = this.isAscendingNext ? arpeggio : [...arpeggio].reverse();
            const direction = this.isAscendingNext ? 'ascending' : 'descending';
            
            // Toggle for next time
            this.isAscendingNext = !this.isAscendingNext;
            
            const now = Tone.now();
            
            // Play fast, bright arpeggio celebration
            playSequence.forEach((note, index) => {
                const startTime = now + (index * 0.03); // Much faster timing (was 0.12)
                const duration = 0.1; // Shorter, snappier duration
                
                this.brightSynth.triggerAttackRelease(note, duration, startTime);
            });
            
            console.log(`Playing fast, bright ${direction} victory arpeggio in ${chordName} major key`);
        } catch (e) {
            console.error("Error playing retro victory sound:", e);
        }
    }

    // Play a countdown beep (warmer)
    playCountdownBeep() {
        if (!this.isInitialized || !this.synth) return;
        
        try {
            const now = Tone.now();
            
            // Create a warm beep with lower pitch
            this.synth.triggerAttackRelease('G4', 0.15, now); // Lower octave, longer duration
            
        } catch (e) {
            console.error("Error playing countdown beep:", e);
        }
    }

    // Additional method: Play a quick feedback sound for successful movement detection
    playFeedbackBeep() {
        if (!this.isInitialized || !this.synth) return;
        
        try {
            const now = Tone.now();
            
            // Create a subtle, warm feedback beep
            this.synth.triggerAttackRelease('C4', 0.08, now); // Lower pitch, slightly longer
            
        } catch (e) {
            console.error("Error playing feedback beep:", e);
        }
    }

    // Method to create ambient background sounds (optional)
    createAmbientLoop() {
        if (!this.isInitialized) return null;
        
        try {
            // Create a warm ambient pad
            const pad = new Tone.Synth({
                oscillator: {
                    type: "sine" // Warm sine wave
                },
                envelope: {
                    attack: 3,    // Very slow attack
                    decay: 2,     // Gentle decay
                    sustain: 0.05, // Very quiet sustain
                    release: 4    // Long release
                }
            });

            const reverb = new Tone.Reverb(6).toDestination(); // More reverb for warmth
            const filter = new Tone.Filter(300, "lowpass"); // Warm filter
            
            pad.chain(filter, reverb);

            return pad;
        } catch (e) {
            console.error("Error creating ambient loop:", e);
            return null;
        }
    }

    // Clean up resources
    dispose() {
        try {
            if (this.synth) {
                this.synth.dispose();
            }
            if (this.polySynth) {
                this.polySynth.dispose();
            }
            if (this.filterSynth) {
                this.filterSynth.dispose();
            }
            if (this.brightSynth) {
                this.brightSynth.dispose();
            }
            console.log("AudioManager disposed successfully.");
        } catch (e) {
            console.error("Error disposing AudioManager:", e);
        }
    }
}