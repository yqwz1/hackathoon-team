import { Component, type ReactNode } from "react";

/** Catches a failed lazy-chunk download (slow or interrupted network) and offers a reload instead of a blank page. */
export class ChunkBoundary extends Component<{ children: ReactNode; message: string; retry: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="panel max-w-2xl p-6">
        <p>{this.props.message}</p>
        <button className="btn-primary mt-4" onClick={() => window.location.reload()}>{this.props.retry}</button>
      </div>
    );
  }
}
