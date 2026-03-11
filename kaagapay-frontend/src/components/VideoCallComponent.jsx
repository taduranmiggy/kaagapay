import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { videoCallService } from '../services';

/**
 * ============================================================================
 * VIDEO CALL COMPONENT - WebRTC Integration Placeholders
 * ============================================================================
 * 
 * This component provides a complete UI for video calling functionality.
 * To integrate real video functionality, implement one of these WebRTC services:
 * 
 * RECOMMENDED WEBRTC SERVICES:
 * 
 * 1. TWILIO VIDEO (https://www.twilio.com/video)
 *    - Full-featured, enterprise-ready
 *    - Easy integration with npm package: twilio-video
 *    - Installation: npm install twilio-video
 *    - Backend: Generate access tokens using Twilio SDK
 * 
 * 2. AGORA.IO (https://www.agora.io)
 *    - Low latency, great for healthcare
 *    - Installation: npm install agora-rtc-sdk-ng
 *    - Supports screen sharing, recording
 * 
 * 3. JITSI MEET (https://jitsi.org) - FREE/OPEN SOURCE
 *    - Self-hosted or cloud option
 *    - Installation: npm install @jitsi/react-sdk
 *    - No backend token generation needed
 *    - Good for MVP/testing
 * 
 * 4. DAILY.CO (https://daily.co)
 *    - Developer-friendly API
 *    - Installation: npm install @daily-co/daily-js
 *    - Quick setup
 * 
 * INTEGRATION STEPS:
 * 1. Choose a WebRTC provider and install their SDK
 * 2. Replace the placeholder methods below with actual SDK calls
 * 3. Update the backend VideoCallController to generate room tokens
 * 4. Implement signaling for call notifications (WebSocket)
 * 
 * PLACEHOLDER METHODS TO REPLACE:
 * - initializeWebRTC() - Initialize the WebRTC SDK connection
 * - connectToRoom() - Join a video room with room_id and access token
 * - publishLocalTracks() - Publish local audio/video tracks
 * - subscribeToRemoteTracks() - Subscribe to remote participant tracks
 * - handleScreenShare() - Implement screen sharing
 * - handleRecording() - Implement call recording
 * ============================================================================
 */

const VideoCallComponent = ({ 
  consultationId,      // Consultation ID for the call
  participantName,     // Name of the other participant
  onCallEnd,           // Callback when call ends
  // Legacy props for backwards compatibility
  consultation,
  onClose, 
  onCallEnded 
}) => {
  // Normalize props for backwards compatibility
  const effectiveConsultationId = consultationId || consultation?.id;
  const effectiveParticipantName = participantName || consultation?.patient_name || 'Participant';
  const effectiveOnCallEnd = onCallEnd || onCallEnded || onClose;
  
  const { user } = useAuth();
  const [callStatus, setCallStatus] = useState('idle'); // idle, initiating, ringing, connected, ended
  const [activeCall, setActiveCall] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [error, setError] = useState(null);
  const [callType, setCallType] = useState('video');
  const [connectionQuality, setConnectionQuality] = useState('good'); // good, fair, poor
  
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const durationIntervalRef = useRef(null);
  
  // ============================================================================
  // WEBRTC PLACEHOLDER: Add your WebRTC SDK refs here
  // Example for Twilio: const roomRef = useRef(null);
  // Example for Agora: const clientRef = useRef(null);
  // ============================================================================
  const webrtcClientRef = useRef(null);
  const webrtcRoomRef = useRef(null);

  /**
   * WEBRTC PLACEHOLDER: Initialize WebRTC SDK
   * Replace this with actual SDK initialization
   * 
   * Example for Twilio:
   * import Video from 'twilio-video';
   * const room = await Video.connect(accessToken, { name: roomId });
   * 
   * Example for Agora:
   * const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
   * await client.join(appId, channel, token, uid);
   */
  const initializeWebRTC = async (roomId, accessToken) => {
    console.log('🎥 [WebRTC Placeholder] Initializing WebRTC connection...');
    console.log('📍 Room ID:', roomId);
    console.log('🔑 Access Token:', accessToken ? 'Present' : 'Missing');
    
    // PLACEHOLDER: Replace with actual WebRTC SDK initialization
    // Example implementation structure:
    /*
    try {
      // For Twilio:
      const room = await Video.connect(accessToken, {
        name: roomId,
        audio: true,
        video: { width: 640, height: 480 }
      });
      webrtcRoomRef.current = room;
      
      // Handle remote participants
      room.on('participantConnected', handleParticipantConnected);
      room.on('participantDisconnected', handleParticipantDisconnected);
      
      // Publish local tracks
      room.localParticipant.tracks.forEach(publication => {
        if (publication.track) {
          localVideoRef.current.appendChild(publication.track.attach());
        }
      });
      
      return true;
    } catch (error) {
      console.error('WebRTC connection failed:', error);
      return false;
    }
    */
    
    // Simulate connection delay for demo
    await new Promise(resolve => setTimeout(resolve, 1500));
    return true;
  };

  /**
   * WEBRTC PLACEHOLDER: Connect to video room
   */
  const connectToRoom = async (roomId) => {
    console.log('🔗 [WebRTC Placeholder] Connecting to room:', roomId);
    // PLACEHOLDER: Implement room connection
    return true;
  };

  /**
   * WEBRTC PLACEHOLDER: Handle screen sharing
   */
  const handleScreenShare = async () => {
    console.log('🖥️ [WebRTC Placeholder] Screen share requested');
    // PLACEHOLDER: Implement screen sharing
    /*
    const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    // Replace video track with screen share track
    */
    alert('Screen sharing coming soon! Integrate WebRTC SDK to enable.');
  };

  /**
   * WEBRTC PLACEHOLDER: Handle call recording
   */
  const handleRecording = async () => {
    console.log('⏺️ [WebRTC Placeholder] Recording requested');
    // PLACEHOLDER: Implement recording
    /*
    // Agora Cloud Recording or Twilio Recording API
    */
    alert('Call recording coming soon! Requires server-side implementation.');
  };

  // Check for existing active call
  useEffect(() => {
    const checkExistingCall = async () => {
      try {
        const response = await videoCallService.getByConsultation(effectiveConsultationId);
        const calls = response.data?.data || [];
        const activeCalls = calls.filter(c => ['ringing', 'connected'].includes(c.status));
        if (activeCalls.length > 0) {
          setActiveCall(activeCalls[0]);
          setCallStatus(activeCalls[0].status);
        }
      } catch (error) {
        console.error('Failed to check existing calls:', error);
      }
    };
    
    if (effectiveConsultationId) {
      checkExistingCall();
    }
  }, [effectiveConsultationId]);

  // Duration timer
  useEffect(() => {
    if (callStatus === 'connected') {
      durationIntervalRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    }
    
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [callStatus]);

  // Initialize local media stream
  const initializeLocalStream = useCallback(async () => {
    try {
      const constraints = {
        audio: true,
        video: callType === 'video' ? { width: 640, height: 480 } : false,
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      
      if (localVideoRef.current && callType === 'video') {
        localVideoRef.current.srcObject = stream;
      }
      
      return stream;
    } catch (error) {
      console.error('Failed to access media devices:', error);
      setError('Could not access camera/microphone. Please check permissions.');
      throw error;
    }
  }, [callType]);

  // Cleanup media streams
  const cleanupStreams = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    // WEBRTC PLACEHOLDER: Cleanup WebRTC resources
    if (webrtcRoomRef.current) {
      // webrtcRoomRef.current.disconnect();
      webrtcRoomRef.current = null;
    }
  }, []);

  // Initiate a call
  const initiateCall = async () => {
    try {
      setError(null);
      setCallStatus('initiating');
      
      // Initialize local stream first
      await initializeLocalStream();
      
      // Create call on server
      const response = await videoCallService.initiate(effectiveConsultationId, callType);
      const call = response.data?.data;
      
      if (call) {
        setActiveCall(call);
        setCallStatus('ringing');
        
        // WEBRTC PLACEHOLDER: Initialize WebRTC with room credentials
        // const accessToken = call.access_token; // Get from backend
        // await initializeWebRTC(call.room_id, accessToken);
        
        // Poll for call status updates
        startStatusPolling(call.id);
      }
    } catch (error) {
      console.error('Failed to initiate call:', error);
      setError(error.response?.data?.message || 'Failed to start call');
      setCallStatus('idle');
      cleanupStreams();
    }
  };

  // Join an existing call
  const joinCall = async (callId) => {
    try {
      setError(null);
      setCallStatus('initiating');
      
      // Initialize local stream
      await initializeLocalStream();
      
      // Join call on server
      const response = await videoCallService.join(callId);
      const call = response.data?.data;
      
      if (call) {
        setActiveCall(call);
        setCallStatus('connected');
        setCallDuration(0);
      }
    } catch (error) {
      console.error('Failed to join call:', error);
      setError(error.response?.data?.message || 'Failed to join call');
      setCallStatus('idle');
      cleanupStreams();
    }
  };

  // End the call
  const endCall = async () => {
    try {
      if (activeCall?.id) {
        await videoCallService.end(activeCall.id);
      }
    } catch (error) {
      console.error('Failed to end call:', error);
    } finally {
      cleanupStreams();
      setCallStatus('ended');
      setActiveCall(null);
      if (effectiveOnCallEnd) {
        effectiveOnCallEnd();
      }
    }
  };

  // Leave the call (without ending for others)
  const leaveCall = async () => {
    try {
      if (activeCall?.id) {
        await videoCallService.leave(activeCall.id);
      }
    } catch (error) {
      console.error('Failed to leave call:', error);
    } finally {
      cleanupStreams();
      setCallStatus('ended');
      setActiveCall(null);
      if (effectiveOnCallEnd) {
        effectiveOnCallEnd();
      }
    }
  };

  // Decline incoming call
  const declineCall = async () => {
    try {
      if (activeCall?.id) {
        await videoCallService.decline(activeCall.id);
      }
    } catch (error) {
      console.error('Failed to decline call:', error);
    } finally {
      setCallStatus('idle');
      setActiveCall(null);
      if (onClose) {
        onClose();
      }
    }
  };

  // Toggle mute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  // Toggle video
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  // Poll for status updates
  const startStatusPolling = (callId) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await videoCallService.getStatus(callId);
        const status = response.data?.data?.status;
        
        if (status === 'connected') {
          setCallStatus('connected');
          setCallDuration(0);
          clearInterval(pollInterval);
        } else if (['ended', 'missed', 'declined', 'failed'].includes(status)) {
          setCallStatus('ended');
          cleanupStreams();
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Status poll error:', error);
      }
    }, 2000);

    // Clear polling after 60 seconds (timeout)
    setTimeout(() => {
      clearInterval(pollInterval);
      if (callStatus === 'ringing') {
        setCallStatus('ended');
        setError('Call timed out - no answer');
        cleanupStreams();
      }
    }, 60000);
  };

  // Format duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get participant info
  const getOtherParticipant = () => {
    if (user?.role === 'user') {
      return consultation?.doctor?.name || consultation?.nurse?.name || 'Health Worker';
    }
    return consultation?.patient?.name || 'Patient';
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupStreams();
    };
  }, [cleanupStreams]);

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col z-50">
      {/* Header */}
      <div className="bg-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📹</span>
          <div>
            <h2 className="text-white font-semibold">
              {callType === 'video' ? 'Video' : 'Voice'} Call
            </h2>
            <p className="text-gray-400 text-sm">
              Consultation #{consultation?.consultation_number}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {callStatus === 'connected' && (
            <span className="text-green-400 font-mono">
              🔴 {formatDuration(callDuration)}
            </span>
          )}
          <button
            onClick={onClose || leaveCall}
            className="text-gray-400 hover:text-white p-2"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main call area */}
      <div className="flex-1 relative flex items-center justify-center">
        {/* Error message */}
        {error && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-4 py-2 rounded-lg z-10">
            {error}
          </div>
        )}

        {/* Idle state - Call controls */}
        {callStatus === 'idle' && (
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-6">
              <span className="text-5xl">👤</span>
            </div>
            <h3 className="text-white text-xl mb-2">{getOtherParticipant()}</h3>
            <p className="text-gray-400 mb-8">Start a call</p>
            
            <div className="flex gap-4 justify-center mb-6">
              <button
                onClick={() => setCallType('video')}
                className={`px-4 py-2 rounded-lg ${callType === 'video' ? 'bg-emerald-500 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                📹 Video Call
              </button>
              <button
                onClick={() => setCallType('voice')}
                className={`px-4 py-2 rounded-lg ${callType === 'voice' ? 'bg-emerald-500 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                📞 Voice Call
              </button>
            </div>

            <button
              onClick={initiateCall}
              className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 text-white text-2xl transition"
            >
              📞
            </button>
          </div>
        )}

        {/* Initiating state */}
        {callStatus === 'initiating' && (
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <span className="text-5xl">📞</span>
            </div>
            <h3 className="text-white text-xl mb-2">Connecting...</h3>
            <p className="text-gray-400">Setting up your call</p>
          </div>
        )}

        {/* Ringing state */}
        {callStatus === 'ringing' && (
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <span className="text-5xl">📞</span>
            </div>
            <h3 className="text-white text-xl mb-2">Calling {getOtherParticipant()}...</h3>
            <p className="text-gray-400 mb-8">Waiting for answer</p>
            
            <button
              onClick={endCall}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white text-2xl transition"
            >
              📵
            </button>
          </div>
        )}

        {/* Connected state */}
        {callStatus === 'connected' && (
          <div className="w-full h-full relative">
            {/* Remote video (main) */}
            {callType === 'video' ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover bg-gray-800"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-800">
                <div className="text-center">
                  <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <span className="text-5xl">👤</span>
                  </div>
                  <h3 className="text-white text-xl">{getOtherParticipant()}</h3>
                  <p className="text-green-400">Connected</p>
                </div>
              </div>
            )}

            {/* Local video (picture-in-picture) */}
            {callType === 'video' && (
              <div className="absolute bottom-24 right-4 w-32 h-24 md:w-48 md:h-36 rounded-lg overflow-hidden shadow-lg border-2 border-gray-700">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover bg-gray-700 ${isVideoOff ? 'hidden' : ''}`}
                />
                {isVideoOff && (
                  <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                    <span className="text-2xl">📵</span>
                  </div>
                )}
              </div>
            )}

            {/* Call info overlay */}
            <div className="absolute top-4 left-4 bg-black/50 rounded-lg px-3 py-2">
              <p className="text-white font-medium">{getOtherParticipant()}</p>
              <p className="text-green-400 text-sm">● Connected • {formatDuration(callDuration)}</p>
            </div>
          </div>
        )}

        {/* Ended state */}
        {callStatus === 'ended' && (
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-6">
              <span className="text-5xl">📵</span>
            </div>
            <h3 className="text-white text-xl mb-2">Call Ended</h3>
            <p className="text-gray-400 mb-6">Duration: {formatDuration(callDuration)}</p>
            
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setCallStatus('idle')}
                className="px-6 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600"
              >
                Call Again
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Call controls */}
      {callStatus === 'connected' && (
        <div className="bg-gray-800 px-4 py-4">
          <div className="flex items-center justify-center gap-6">
            {/* Mute button */}
            <button
              onClick={toggleMute}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition ${
                isMuted ? 'bg-red-500 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? '🔇' : '🎤'}
            </button>

            {/* Video toggle (only for video calls) */}
            {callType === 'video' && (
              <button
                onClick={toggleVideo}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition ${
                  isVideoOff ? 'bg-red-500 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'
                }`}
                title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
              >
                {isVideoOff ? '📵' : '📹'}
              </button>
            )}

            {/* End call button */}
            <button
              onClick={endCall}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white text-2xl transition"
              title="End call"
            >
              📵
            </button>
          </div>
        </div>
      )}

      {/* Incoming call alert (when ringing as recipient) */}
      {activeCall && callStatus === 'ringing' && activeCall.initiated_by !== user?.id && (
        <div className="absolute inset-0 bg-gray-900/95 flex items-center justify-center">
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-6 animate-bounce">
              <span className="text-5xl">📞</span>
            </div>
            <h3 className="text-white text-xl mb-2">Incoming Call</h3>
            <p className="text-gray-400 mb-8">{activeCall.initiator?.name || 'Unknown'}</p>
            
            <div className="flex gap-6 justify-center">
              <button
                onClick={declineCall}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white text-2xl transition"
                title="Decline"
              >
                📵
              </button>
              <button
                onClick={() => joinCall(activeCall.id)}
                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 text-white text-2xl transition"
                title="Answer"
              >
                📞
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoCallComponent;
