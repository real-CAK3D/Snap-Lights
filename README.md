# Snap Lights

One app for a gesture-controlled room, on any phone, tablet, laptop or computer. Wave at a webcam, grab a color out of the air, throw it at a lamp.

The first time you open it on a device, you say what the device is and what it should do. You can pick more than one:

- **Remote**: drag each light, TV or plug onto its real spot in the camera picture, choose which Home Assistant device each one controls, give a device its own hand sign, and start couch mode
- **Magic screen**: the big screen you look at while doing gestures
- **Room view**: the live camera with your hands drawn over it, plus the settings
- **Camera**: the device's own camera watches the room and sends its pictures to the computer that does the hand tracking

Every device sees the same live room, so a laptop can be the magic screen and the camera while a phone is the remote. Use the Setup button to change a device's roles.

The website only remembers the address of your own computer and sends you there; the app then runs from that computer, over your own Tailscale network. Nothing from your room passes through the website. It links to the owner's computer by default; "Use a different computer" lets you type another address.

The tracking server is not part of this repository.
