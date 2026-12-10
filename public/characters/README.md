# Mixamo characters for the scroll story

Put the files from Mixamo (https://www.mixamo.com, free Adobe account) in this folder with these names.
Any file that is missing keeps the built-in mannequin, so you can add them one at a time.

| File | What to download |
| --- | --- |
| `customer.fbx` | A casual adult character. **Format:** FBX Binary (.fbx), **Pose:** T-pose |
| `waiter.fbx` | A second character for the server. Same settings |
| `chef.fbx` | A third character for the chef. Same settings. The story puts a chef's toque on his head |
| `walking.fbx` *(optional)* | Select the customer character, search **Walking**, tick **In Place**. **Format:** FBX Binary, **Skin:** Without Skin, **Frames per second:** 30 |

`.glb` files with the same names work too (for example after converting in Blender to make them smaller).
To give one character its own walk, add `customer-walking.fbx` (or `waiter-`, `chef-`).

How it works: the story still poses its invisible mannequins from the scroll position, and
`src/story/avatars.js` copies every joint rotation onto the Mixamo skeleton (`mixamorig` bones),
so sitting, reading, ordering, kneading and the oven work all play on the real characters.
The walk clip, when present, drives the legs and hips while walking.

Licensing: Mixamo characters and animations are free to use in your own projects, but Adobe's terms
don't allow redistributing the raw files on their own. Keep them out of a public repository.
