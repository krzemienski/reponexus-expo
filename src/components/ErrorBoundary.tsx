import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, ScrollView } from 'react-native';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, errorInfo: ErrorInfo) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details
    console.error('[ErrorBoundary] Caught error:', error);
    console.error('[ErrorBoundary] Error info:', errorInfo);

    this.setState({
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.state.errorInfo!);
      }

      // Default error UI
      return (
        <View className="flex-1 bg-red-50 p-4 justify-center">
          <Text className="text-red-900 text-xl font-bold mb-4">
            Something went wrong
          </Text>
          <ScrollView className="bg-white p-4 rounded-lg border border-red-200">
            <Text className="text-red-800 font-semibold mb-2">
              {this.state.error.name}: {this.state.error.message}
            </Text>
            {this.state.errorInfo && (
              <Text className="text-red-700 text-xs font-mono">
                {this.state.errorInfo.componentStack}
              </Text>
            )}
            {this.state.error.stack && (
              <Text className="text-red-600 text-xs font-mono mt-2">
                {this.state.error.stack}
              </Text>
            )}
          </ScrollView>
        </View>
      );
    }

    return this.props.children;
  }
}
