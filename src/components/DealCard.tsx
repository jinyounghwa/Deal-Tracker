"use client";

import { useEffect, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { intervalToDuration, formatDuration } from "date-fns";
import { ExternalLink, Clock, Globe, MapPin } from "lucide-react";
import { getSourceTimezone, convertToSourceTime } from "@/lib/crawler/timezones";

interface DealCardProps {
  deal: {
    id: string;
    source: string;
    title: string;
    imageUrl?: string;
    discountRate?: number;
    finalPrice: number;
    targetUrl: string;
    expiresAt: string; // ISO string
  };
}

export default function DealCard({ deal }: DealCardProps) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const expiresAtDate = new Date(deal.expiresAt);

  // Get browser's timezone
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // Local Time (Browser)
  const localTime = formatInTimeZone(expiresAtDate, browserTz, "MMM d, HH:mm");

  // Origin Time (Source-specific)
  const sourceTimezone = getSourceTimezone(deal.source);
  const originTimeInfo = convertToSourceTime(expiresAtDate, deal.source);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      if (now >= expiresAtDate) {
        setTimeLeft("Expired");
        clearInterval(timer);
        return;
      }

      const duration = intervalToDuration({ start: now, end: expiresAtDate });
      setTimeLeft(
        `${duration.days ? duration.days + "d " : ""}${String(duration.hours).padStart(2, "0")}:${String(duration.minutes).padStart(2, "0")}:${String(duration.seconds).padStart(2, "0")}`
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAtDate]);

  return (
    <div className="deal-card">
      <div className="image-container">
        {deal.imageUrl && <img src={deal.imageUrl} alt={deal.title} />}
        {deal.discountRate && (
          <div className="discount-badge">-{deal.discountRate}%</div>
        )}
      </div>
      
      <div className="content">
        <div className="source-row">
          <span className="source-tag">{deal.source}</span>
          <span className="price">${deal.finalPrice.toFixed(2)}</span>
        </div>
        <h3 className="title">{deal.title}</h3>
        
        <div className="time-section">
          <div className="time-row countdown">
            <Clock size={16} />
            <span className="label">Remaining:</span>
            <span className="value critical">{timeLeft}</span>
          </div>
          <div className="time-row">
            <MapPin size={16} />
            <span className="label">Local:</span>
            <span className="value">{localTime}</span>
          </div>
          <div className="time-row">
            <Globe size={16} />
            <span className="label">Origin:</span>
            <span className="value">{originTimeInfo.originTime}</span>
          </div>
        </div>

        <a 
          href={deal.targetUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="action-button"
        >
          Go to Deal <ExternalLink size={16} />
        </a>
      </div>

      <style jsx>{`
        .deal-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          overflow: hidden;
          transition: transform 0.2s, box-shadow 0.2s;
          display: flex;
          flex-direction: column;
        }
        .deal-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
          border-color: rgba(255, 255, 255, 0.2);
        }
        .image-container {
          position: relative;
          aspect-ratio: 1 / 1;
          background: #1a1a1a;
        }
        .image-container img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .discount-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          background: #ff3b30;
          color: white;
          padding: 4px 8px;
          border-radius: 8px;
          font-weight: bold;
          font-size: 0.85rem;
        }
        .content {
          padding: 16px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .source-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .source-tag {
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #8e8e93;
          font-weight: 600;
        }
        .price {
          font-weight: 700;
          color: #34c759;
          font-size: 1.1rem;
        }
        .title {
          font-size: 1rem;
          font-weight: 600;
          margin: 0 0 16px 0;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          min-height: 2.8em;
        }
        .time-section {
          background: rgba(0, 0, 0, 0.2);
          padding: 12px;
          border-radius: 12px;
          margin-bottom: 16px;
        }
        .time-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
          color: #aeaeb2;
          margin-bottom: 6px;
        }
        .time-row:last-child {
          margin-bottom: 0;
        }
        .label {
          min-width: 65px;
        }
        .value {
          color: #ffffff;
          font-family: inherit;
        }
        .value.critical {
          color: #ff3b30;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }
        .action-button {
          margin-top: auto;
          background: #007aff;
          color: white;
          text-decoration: none;
          padding: 10px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-weight: 600;
          font-size: 0.9rem;
          transition: background 0.2s;
        }
        .action-button:hover {
          background: #0056b3;
        }
      `}</style>
    </div>
  );
}
