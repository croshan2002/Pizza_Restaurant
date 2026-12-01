import { Component } from 'react'

// If WebGL is unavailable or the 3D chunk fails to load, keep the page working without the 3D pizza.
export default class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    console.warn('3D pizza disabled:', err?.message)
  }
  render() {
    if (this.state.failed) return <div className="stage__fallback" aria-hidden="true" />
    return this.props.children
  }
}
