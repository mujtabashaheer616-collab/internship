import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { AvailabilitySlot } from '../../types';
import { format, parseISO } from 'date-fns';

interface RequestMeetingModalProps {
  slot: AvailabilitySlot;
  hostName: string;
  onClose: () => void;
  onSubmit: (topic: string) => void;
}

export const RequestMeetingModal: React.FC<RequestMeetingModalProps> = ({
  slot,
  hostName,
  onClose,
  onSubmit,
}) => {
  const [topic, setTopic] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md animate-slide-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Request Meeting</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <p className="text-sm text-gray-600">
            With <span className="font-medium text-gray-900">{hostName}</span> on{' '}
            <span className="font-medium text-gray-900">
              {format(parseISO(slot.date), 'EEEE, MMM d')}
            </span>{' '}
            from {slot.startTime} to {slot.endTime}
          </p>
          <Input
            label="What would you like to discuss?"
            placeholder="e.g. Series A follow-up"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-200">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!topic.trim()}
            onClick={() => onSubmit(topic.trim())}
          >
            Send Request
          </Button>
        </div>
      </div>
    </div>
  );
};
