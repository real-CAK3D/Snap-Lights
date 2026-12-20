# Snap Lights

Phone app for a gesture-controlled room. Wave at a webcam, grab a color out of the air, throw it at a lamp.

Use it to:

- drag each light, TV or plug onto its real spot in the camera picture
- choose which Home Assistant device each one controls, and which ones are in use
- give a device its own hand sign that switches it on or off
- start couch mode, which zooms the camera in on you for five minutes

It is a single static page. It talks straight from your phone to the computer that runs the hand tracking, over your own Tailscale network. Nothing from your room passes through the website, and the page has no address built in: you type your own the first time.

The tracking server is not part of this repository.
