import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, ScreenShare,
  MonitorOff, PhoneCall,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { entrepreneurs, investors } from '../../data/users';
import toast from 'react-hot-toast';

const allUsers = [...entrepreneurs, ...investors];

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export const VideoCallPage: React.FC = () => {
  const { user } = useAuth();
  const { peerId } = useParams();
  const navigate = useNavigate();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const [callState, setCallState] = useState<'lobby' | 'in-call' | 'ended'>('lobby');
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [duration, setDuration] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const peer = allUsers.find((u) => u.id === peerId);
  const peerName = peer?.name ?? 'Meeting participant';

  // Call timer
  useEffect(() => {
    if (callState !== 'in-call') return;
    const interval = setInterval(() => setDuration((d) => d + 1), 1000);
    return () => clearInterval(interval);
  }, [callState]);

  const stopStream = (stream: MediaStream | null) => {
    stream?.getTracks().forEach((track) => track.stop());
  };

  const startLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setMediaError(null);
    } catch (err) {
      setMediaError(
        'Could not access camera/microphone. Check browser permissions — the call will continue in audio-off preview mode.'
      );
    }
  };

  const startCall = async () => {
    await startLocalMedia();
    setCallState('in-call');
    setDuration(0);
    toast.success(`Call started with ${peerName}`);
  };

  const endCall = () => {
    stopStream(streamRef.current);
    stopStream(screenStreamRef.current);
    streamRef.current = null;
    screenStreamRef.current = null;
    setCallState('ended');
    toast('Call ended', { icon: '📞' });
  };

  const toggleMic = () => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = !track.enabled;
    setMicOn((v) => !v);
  };

  const toggleCamera = () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) track.enabled = !track.enabled;
    setCameraOn((v) => !v);
  };

  const toggleScreenShare = async () => {
    if (!sharingScreen) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = screenStream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        setSharingScreen(true);
        // Auto revert if the user stops sharing from the browser's own UI
        screenStream.getVideoTracks()[0].onended = () => {
          if (localVideoRef.current) localVideoRef.current.srcObject = streamRef.current;
          setSharingScreen(false);
        };
      } catch {
        toast.error('Screen share was cancelled or is unavailable');
      }
    } else {
      stopStream(screenStreamRef.current);
      screenStreamRef.current = null;
      if (localVideoRef.current) localVideoRef.current.srcObject = streamRef.current;
      setSharingScreen(false);
    }
  };

  useEffect(() => {
    return () => {
      stopStream(streamRef.current);
      stopStream(screenStreamRef.current);
    };
  }, []);

  if (!user) return null;

  // --- Lobby screen ---
  if (callState === 'lobby') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center animate-fade-in">
        <Avatar
          src={peer?.avatarUrl ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(peerName)}`}
          alt={peerName}
          size="xl"
          className="mb-4"
        />
        <h1 className="text-xl font-bold text-gray-900">Ready to call {peerName}?</h1>
        <p className="text-gray-500 mt-1 mb-6">
          Your camera and microphone will turn on when you join.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button variant="primary" leftIcon={<PhoneCall size={18} />} onClick={startCall}>
            Start Call
          </Button>
        </div>
      </div>
    );
  }

  // --- Ended screen ---
  if (callState === 'ended') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center animate-fade-in">
        <h1 className="text-xl font-bold text-gray-900">Call ended</h1>
        <p className="text-gray-500 mt-1 mb-6">
          You were on a call with {peerName} for {formatDuration(duration)}.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate('/calendar')}>
            Back to Calendar
          </Button>
          <Button variant="primary" onClick={() => setCallState('lobby')}>
            Call Again
          </Button>
        </div>
      </div>
    );
  }

  // --- In-call screen ---
  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-gray-900 rounded-lg overflow-hidden animate-fade-in">
      {/* Remote participant area (mocked — no signaling server) */}
      <div className="relative flex-1 flex items-center justify-center bg-gray-800">
        <div className="flex flex-col items-center text-white">
          <Avatar
            src={peer?.avatarUrl ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(peerName)}`}
            alt={peerName}
            size="xl"
          />
          <p className="mt-3 font-medium">{peerName}</p>
          <p className="text-sm text-gray-400">{formatDuration(duration)}</p>
        </div>

        {/* Local preview (real camera/screen-share feed) */}
        <div className="absolute bottom-4 right-4 w-40 h-28 md:w-56 md:h-36 bg-black rounded-lg overflow-hidden shadow-lg ring-1 ring-white/20">
          {cameraOn || sharingScreen ? (
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Avatar src={user.avatarUrl} alt={user.name} size="md" />
            </div>
          )}
          <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
            You
          </span>
        </div>

        {mediaError && (
          <div className="absolute top-4 left-4 right-4 bg-warning-50 text-warning-700 text-sm rounded-md px-3 py-2">
            {mediaError}
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div className="flex items-center justify-center gap-3 bg-gray-900 py-4 border-t border-gray-800">
        <button
          onClick={toggleMic}
          className={`p-3 rounded-full transition-colors ${
            micOn ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-error-500 hover:bg-error-700 text-white'
          }`}
          title={micOn ? 'Mute microphone' : 'Unmute microphone'}
        >
          {micOn ? <Mic size={20} /> : <MicOff size={20} />}
        </button>

        <button
          onClick={toggleCamera}
          className={`p-3 rounded-full transition-colors ${
            cameraOn ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-error-500 hover:bg-error-700 text-white'
          }`}
          title={cameraOn ? 'Turn camera off' : 'Turn camera on'}
        >
          {cameraOn ? <VideoIcon size={20} /> : <VideoOff size={20} />}
        </button>

        <button
          onClick={toggleScreenShare}
          className={`p-3 rounded-full transition-colors ${
            sharingScreen ? 'bg-primary-600 hover:bg-primary-700 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
          title={sharingScreen ? 'Stop screen share' : 'Share screen'}
        >
          {sharingScreen ? <MonitorOff size={20} /> : <ScreenShare size={20} />}
        </button>

        <button
          onClick={endCall}
          className="p-3 rounded-full bg-error-500 hover:bg-error-700 text-white ml-2"
          title="End call"
        >
          <PhoneOff size={20} />
        </button>
      </div>
    </div>
  );
};
