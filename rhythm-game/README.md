# Giant Steps - Rhythm Game Extension

A standalone rhythm game inspired by the narrative game "Giant Steps" and John Coltrane's legendary composition. This game captures the anxiety and intensity of jazz performance through interactive gameplay.

## Overview

You play as Desmond at Tall's jazz club, performing "Giant Steps" while managing performance anxiety. The game combines classic rhythm game mechanics (similar to Guitar Hero or Friday Night Funkin') with anxiety management systems that reflect the emotional core of the original narrative game.

## How to Play

### Controls
- **D, F, J, K** - Play notes in lanes 1-4 (from left to right)
- **SPACEBAR (Hold)** - Breathe to reduce anxiety (slows down time)

### Objective
Hit the falling notes when they reach the white line at the bottom of the screen. Your timing determines your score:
- **Perfect** (green) - Hit within the inner zone
- **Good** (orange) - Hit within the outer zone
- **Miss** (red) - Note passed without hitting

### Anxiety Mechanic
- Missing notes increases your **anxiety level**
- Higher anxiety makes notes fall faster and the screen turns red
- Hit notes perfectly to reduce anxiety
- Hold **SPACEBAR** to breathe and calm down (pauses gameplay)

### Scoring
- Perfect hits: 100 points
- Good hits: 50 points
- Combo multiplier increases with consecutive hits
- Combo resets on miss

## Files Structure

```
rhythm-game/
├── index.html       # Main HTML structure and UI
├── style.css        # Black & white aesthetic, visual styling
├── game.js          # Core game logic and mechanics
└── README.md        # This file
```

## Running the Game

### Option 1: Direct File
Simply open `index.html` in a modern web browser (Chrome, Firefox, Safari, Edge)

### Option 2: Local Server
For better performance and future audio features:

```bash
# Using Python 3
cd rhythm-game
python -m http.server 8000

# Using Node.js (npx)
npx http-server -p 8000

# Then visit: http://localhost:8000
```

## Features Implemented

### ✅ Core Rhythm Mechanics
- 4-lane note highway
- Timing-based hit detection (Perfect/Good/Miss)
- Combo system
- Score calculation

### ✅ Anxiety System
- Dynamic anxiety level (0-100%)
- Speed increases with anxiety
- Visual vignette effect when anxious
- Heartbeat animation that speeds up with anxiety

### ✅ Breathing Mechanic
- Hold spacebar to breathe and reduce anxiety
- Slows down time while breathing
- Visual overlay with breathing animation

### ✅ Visual Feedback
- Hit effects (expanding circles)
- Particle explosions on hits
- Lane flash on key press
- Color-coded judgments (green/orange/red)

### ✅ Note Chart
- Procedurally generated based on "Giant Steps" chord progression
- Increasing difficulty over time
- 32 bars of music patterns
- Inspired by Coltrane's complex chord changes

### ✅ Black & White Aesthetic
- Monochrome color scheme matching the original game
- Color splashes only for feedback (green, orange, red)
- Minimalist UI design

### ✅ Performance Results
- Detailed statistics (Perfect/Good/Miss counts)
- Max combo tracking
- Narrative endings based on performance

## Step-by-Step Integration Guide

### For Future Integration with Main Godot Game

#### Phase 1: Standalone Testing (CURRENT)
1. ✅ Play the game standalone in browser
2. ✅ Test all mechanics work correctly
3. ✅ Gather feedback on difficulty and feel
4. ✅ Adjust timing windows and anxiety rates

#### Phase 2: Audio Implementation
1. Add background music (jazz instrumental)
2. Add sound effects:
   - Note hit sounds (different for Perfect/Good)
   - Miss sound
   - Heartbeat audio
   - Breathing ambient sound
3. Sync note chart to actual music timing
4. Consider licensing or recording original music

#### Phase 3: Visual Polish
1. Add saxophone sprite/animation on the side
2. Implement audience silhouettes in background
3. Add stage lighting effects
4. Create smooth transitions between screens
5. Add accessibility options (colorblind mode, etc.)

#### Phase 4: Godot Integration Options

**Option A: WebView Integration**
- Use Godot's HTMLDialog or custom WebView plugin
- Embed the HTML5 game as a minigame within Godot
- Pass data between Godot and JavaScript via callbacks

**Option B: Full Godot Rebuild**
- Port mechanics to GDScript
- Use Godot's Area2D nodes for lanes
- Implement using Godot's animation and tween systems
- Leverage Godot's audio system for better sync

**Option C: Export as HTML5 & Link**
- Keep as separate web game
- Link from main Godot game
- Opens in browser when player reaches that part

**Recommended: Option B (Full Godot Rebuild)**

##### Step-by-Step Godot Port:

1. **Create Scene Structure**
   ```
   RhythmGame (Node2D)
   ├── Lanes (Node2D)
   │   ├── Lane1 (Area2D)
   │   ├── Lane2 (Area2D)
   │   ├── Lane3 (Area2D)
   │   └── Lane4 (Area2D)
   ├── HitLine (Line2D)
   ├── UI (CanvasLayer)
   │   ├── ScoreLabel
   │   ├── ComboLabel
   │   ├── AnxietyBar
   │   └── JudgmentLabel
   └── NoteSpawner (Node2D)
   ```

2. **Create Note Scene**
   ```
   Note (Area2D)
   ├── Sprite (or ColorRect for black/white)
   └── CollisionShape2D
   ```

3. **Main Game Script (GDScript)**
   ```gdscript
   extends Node2D

   var note_scene = preload("res://scenes/Note.tscn")
   var score = 0
   var combo = 0
   var anxiety = 20.0

   func _process(delta):
       update_anxiety(delta)
       update_notes(delta)
       check_input()

   func spawn_note(lane, timing):
       var note = note_scene.instance()
       note.lane = lane
       note.position = Vector2(lane * lane_width, 0)
       add_child(note)
   ```

4. **Note Movement Script**
   ```gdscript
   extends Area2D

   var lane = 0
   var speed = 300.0
   var hit = false

   func _process(delta):
       if not hit:
           position.y += speed * delta
           if position.y > get_viewport_rect().size.y:
               queue_free()
   ```

5. **Input Handling**
   ```gdscript
   func check_input():
       if Input.is_action_just_pressed("lane_1"):
           check_note_hit(0)
       if Input.is_action_just_pressed("lane_2"):
           check_note_hit(1)
       # etc...
   ```

6. **Anxiety System**
   ```gdscript
   func update_anxiety(delta):
       anxiety += 0.02  # Passive increase
       anxiety = clamp(anxiety, 0, 100)

       # Update visual effects
       $UI/AnxietyBar.value = anxiety

       # Adjust game speed
       var speed_multiplier = 1.0 + (anxiety / 200.0)
       Engine.time_scale = speed_multiplier
   ```

7. **Integration with Main Game**
   - Add as a scene Desmond can enter at Tall's
   - Use the result to affect the narrative
   - Save performance data to affect later story beats

#### Phase 5: Narrative Integration
1. Trigger rhythm game when player enters Tall's
2. Performance affects anxiety level in main game
3. Different endings based on rhythm game performance
4. Unlock special dialogue or scenes for perfect performance

## Design Philosophy

### Anxiety as Gameplay
The anxiety mechanic isn't just a gimmick—it's the core emotional experience:
- **Spiral Effect**: Missing notes → anxiety increases → notes speed up → harder to hit → miss more notes
- **Control Through Breath**: Breathing gives player agency, but requires sacrifice (pausing gameplay)
- **Physical Feedback**: Visual vignette and heartbeat create embodied anxiety

### Accessibility Considerations
- Black and white design helps colorblind players
- Clear visual timing indicators
- Adjustable difficulty through anxiety management
- No flashing lights (mindful of epilepsy)

### Music Theory (Giant Steps)
The note patterns reference Coltrane's composition:
- Wide interval jumps between lanes (like the chord changes)
- Increasing tempo and complexity
- Patterns that feel "impossible" but are achievable
- 32-bar structure following jazz standards

## Future Enhancements

### Audio
- [ ] Full "Giant Steps" backing track
- [ ] Saxophone sample sounds
- [ ] Heartbeat audio synced to visual
- [ ] Ambient jazz club sounds

### Gameplay
- [ ] Multiple difficulty levels
- [ ] More songs/charts
- [ ] Improvisation sections (free-form input)
- [ ] Multiplayer (jam session mode)

### Visual
- [ ] Animated background (club atmosphere)
- [ ] Character sprite showing Desmond playing
- [ ] More particle effects
- [ ] Screen shake on missed notes

### Narrative
- [ ] Pre-game dialogue scene
- [ ] Mid-song story beats
- [ ] Multiple ending cinematics
- [ ] Character reactions based on performance

## Technical Notes

### Performance
- Canvas-based rendering for smooth 60fps
- Efficient particle system
- Optimized hit detection

### Browser Compatibility
- Works in all modern browsers
- No external dependencies
- Pure vanilla JavaScript (no frameworks)
- Future-proof for audio Web Audio API

### Code Structure
- Clean OOP design with single RhythmGame class
- Easy to extend and modify
- Well-commented for understanding
- Modular systems (notes, effects, particles separate)

## Credits

**Concept**: Based on "Giant Steps" by sebastianblue
**Music Inspiration**: "Giant Steps" by John Coltrane (1960)
**Game Design**: Rhythm game mechanics + anxiety narrative
**Tech Stack**: HTML5 Canvas, CSS3, Vanilla JavaScript

## License

This is a fan extension/prototype. All rights to the original "Giant Steps" game and characters belong to sebastianblue. "Giant Steps" composition by John Coltrane is a jazz standard.

---

**Made with anxiety and jazz** 🎷
