# Cook Skill Bench - Remaining TODOs

Here are the next steps to pick up the project in the next session:

- [ ] **Generate Gemini Cooking Video Loops**:
  - Open [video_prompts.md](file:///C:/Users/Temple%20Lodge/.gemini/antigravity/brain/95ce0847-9b49-4094-82e3-39ef79ce3034/video_prompts.md) in the artifacts folder.
  - Copy and paste the prompts into Google Gemini / VideoFX / Veo to generate 5–10 second loops.
- [ ] **Import Video Files**:
  - Save the generated loops as `.mp4` files.
  - Name them exactly matching the database keys:
    - `knife_skills.mp4`
    - `saute.mp4`
    - `emulsion.mp4`
    - `roasting.mp4`
    - `braising.mp4`
    - `poaching.mp4`
    - `breadmaking.mp4`
    - `blanching.mp4`
    - `pan_frying.mp4`
    - `fermentation.mp4`
    - `reduction.mp4`
    - `stock_making.mp4`
  - Create a folder named `videos` under the `public/` directory (i.e. `public/videos/`) and drop these files in.
- [ ] **Verify Video Controls**:
  - Open the app, click "Watch Video" on any technique card, and verify that the real video plays.
  - Test scrubbing, looping, volume toggling, and timed instruction subtitle synchronization.
- [ ] **Add Custom Video Uploads**:
  - Update the "Add Custom Technique" form to allow uploading or specifying a local video path for newly added techniques.
- [ ] **Integrate Soundscapes (Optional)**:
  - Implement synthesized ambient kitchen sounds (sizzling, boiling, chopping, baking hum) using the Web Audio API to play alongside the video clips.
