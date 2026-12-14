import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'WebGL rendering error' };
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#14191F] text-[#E0E6EB] p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-[#C98E2C]" />
          <div className="text-sm font-semibold">3D WebGL Viewport Unavailable</div>
          <p className="text-xs text-[#9AA7B2] max-w-md font-mono">{this.state.message}</p>
          <button
            onClick={this.handleReload}
            className="px-3 py-1.5 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#3E7FB8] text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry 3D View</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
