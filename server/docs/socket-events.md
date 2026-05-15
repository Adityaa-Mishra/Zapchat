# Socket Event Documentation

## Connection

Clients connect to the server with a socket token or guest mode.

Example query params:
- authToken
- guest=true
- gender=male
- preferredGender=female

## Events

### joinQueue
Payload:
- gender
- preferredGender

### matchFound
Server event with:
- roomId
- peerId
- peerProfile

### offer
Forward offer to matched peer.
Payload:
- roomId
- offer

### answer
Forward answer to matched peer.
Payload:
- roomId
- answer

### iceCandidate
Forward ICE candidate.
Payload:
- roomId
- candidate

### nextUser
Terminate current call and re-enter matchmaking.

### sendMessage
Send room chat message.
Payload:
- roomId
- text

### typing
Notify partner that user is typing.
Payload:
- roomId
- isTyping

### callEnded
Notify partner that call has ended.
Payload:
- roomId

### callStarted
Notify the server that the call has started and create a history record.
Payload:
- roomId

### cameraToggle
Forward camera on/off state to the connected peer.
Payload:
- roomId
- enabled (boolean)

### micToggle
Forward microphone on/off state to the connected peer.
Payload:
- roomId
- enabled (boolean)

### switchCamera
Forward front/rear camera switch commands.
Payload:
- roomId
- camera (string)

### reportUser
Report another user during a session.
Payload:
- reportedUserId
- reason

### reportResponse
Server acknowledgement for report submission.
Payload:
- success
- message
- report (optional)

### noUsersOnline
Emitted when no compatible partner joins within 5 minutes.
Payload:
- message

### peerDisconnected
Event sent when a matched partner disconnects or the call is terminated.
Payload:
- roomId

### disconnect
Socket disconnects and cleans up queue/room state.
