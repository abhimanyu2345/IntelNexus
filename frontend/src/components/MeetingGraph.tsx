import { useMemo, useRef, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { type Meeting } from '../services/api';

interface Props {
  meeting: Meeting;
}

export default function MeetingGraph({ meeting }: Props) {
  const graphRef = useRef<any>(null);

  const data = useMemo(() => {
    if (!meeting.graph_json) return { nodes: [], links: [] };
    try {
      const raw = JSON.parse(meeting.graph_json);
      // Deduplicate links and nodes if any (though backend should handle it)
      return raw;
    } catch (e) {
      console.error("Failed to parse graph_json", e);
      return { nodes: [], links: [] };
    }
  }, [meeting.graph_json]);

  // Handle resizing and force adjustments
  useEffect(() => {
    if (graphRef.current) {
      // Force adjustment for a more elegant, spread-out feel
      graphRef.current.d3Force('charge').strength(-200);
      graphRef.current.d3Force('link').distance(70);
      graphRef.current.d3Force('center').strength(0.5);
      
      // Auto-zoom to fit with padding
      setTimeout(() => {
        graphRef.current.zoomToFit(600, 100);
      }, 500);
    }
  }, [data]);

  if (data.nodes.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: '6rem 3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1.5rem', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--surface-border)' }}>
            <span style={{ fontSize: '2rem', opacity: 0.5 }}>🕸️</span>
          </div>
          <h4 style={{ color: 'var(--text-main)', fontSize: '1.2rem', fontWeight: 600 }}>Awaiting Concept Mapping</h4>
          <p style={{ maxWidth: '400px', lineHeight: 1.6, fontSize: '0.9rem' }}>
            We'll plot nodes here once we identify key entities and relationships in your transcript.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel" style={{ height: '700px', overflow: 'hidden', position: 'relative', background: 'rgba(0,0,0,0.2)' }}>
      <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10, pointerEvents: 'none' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-main)' }}>Meeting Knowledge Map</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.02em' }}>Interactive Concept Exploration (Powered by AI REBEL)</p>
      </div>

      {/* Legend */}
      <div style={{ position: 'absolute', bottom: '1.5rem', right: '1.5rem', zIndex: 10, display: 'flex', gap: '1.5rem', background: 'rgba(9,9,11,0.6)', padding: '0.75rem 1.25rem', borderRadius: '12px', backdropFilter: 'blur(8px)', border: '1px solid var(--surface-border)' }}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 500 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 10px #3b82f6' }}></div>
            <span style={{ color: 'var(--text-muted)' }}>Entity</span>
         </div>
         <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 500 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981' }}></div>
            <span style={{ color: 'var(--text-muted)' }}>Decision</span>
         </div>
         <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 500 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', boxShadow: '0 0 10px #f59e0b' }}></div>
            <span style={{ color: 'var(--text-muted)' }}>Action</span>
         </div>
      </div>
      
      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        backgroundColor="rgba(0,0,0,0)"
        nodeLabel={(node: any) => `
          <div style="background: #18181b; color: white; padding: 6px 10px; border-radius: 6px; border: 1px solid #3f3f46; font-family: Inter, sans-serif; font-size: 13px;">
            <div style="font-weight: 700; color: #a1a1aa; font-size: 10px; text-transform: uppercase;">${node.type || 'Entity'}</div>
            <div style="margin-top: 2px;">${node.label}</div>
          </div>
        `}
        
        // Link Styles
        linkColor={() => 'rgba(255, 255, 255, 0.08)'}
        linkWidth={1.5}
        linkDirectionalParticles={2}
        linkDirectionalParticleSpeed={0.005}
        linkDirectionalParticleWidth={1.5}
        linkDirectionalParticleColor={(link: any) => {
           // Color particles based on the source node type or just default
           return link.relation === 'assigned' ? '#f59e0b' : 'var(--primary)';
        }}
        linkCurvature={0.2}

        // Node Visuals
        nodeCanvasObject={(node: any, ctx, globalScale) => {
          const isGlowing = globalScale > 0.5;
          
          let color = '#3b82f6'; // Default (Entity)
          let radius = 5;

          if (node.type === 'Decision') {
            color = '#10b981';
            radius = 7;
          } else if (node.type === 'Action') {
            color = '#f59e0b';
            radius = 6;
          }
          
          // Outer Glow (Bloom)
          if (isGlowing) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = color;
          }

          // Main Node Circle
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
          ctx.fillStyle = color;
          ctx.fill();

          // Reset Shadow 
          ctx.shadowBlur = 0;

          // Labels (Conditional based on zoom or major nodes)
          if (globalScale > 0.8 || node.type !== 'Common') {
             const label = node.label.length > 25 ? node.label.substring(0, 25) + '...' : node.label;
             const fontSize = (node.type === 'Common' ? 12 : 14) / globalScale;
             ctx.font = `${node.type === 'Common' ? '400' : '700'} ${fontSize}px Inter, sans-serif`;
             ctx.textAlign = 'center';
             ctx.textBaseline = 'middle';
             ctx.fillStyle = 'rgba(256, 256, 256, 0.9)';
             ctx.fillText(label, node.x, node.y + (radius + 8) / globalScale);
          }
        }}
        
        nodePointerAreaPaint={(node: any, color, ctx) => {
          ctx.fillStyle = color;
          ctx.beginPath(); 
          ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI, false); 
          ctx.fill();
        }}
      />
    </div>
  );
}
