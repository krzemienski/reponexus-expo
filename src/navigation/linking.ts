import { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import type { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    Linking.createURL('/'),
    'vibecode://',
  ],
  config: {
    screens: {
      Tabs: {
        screens: {
          HomeTab: 'trending',
          ForYouTab: 'for-you',
          SecondTab: 'explore',
          CollectionsTab: 'following',
          ProfileTab: 'profile',
        },
      },
      RepoDetailScreen: {
        path: ':owner/:repo',
        parse: {
          owner: (owner: string) => decodeURIComponent(owner),
          repo: (repo: string) => decodeURIComponent(repo),
        },
      },
      TopicDetailScreen: {
        path: 'topics/:topicName',
        parse: {
          topicName: (topicName: string) => decodeURIComponent(topicName),
        },
      },
      CodeViewerScreen: {
        path: ':owner/:repo/tree/:branch/*',
        parse: {
          owner: (owner: string) => decodeURIComponent(owner),
          repo: (repo: string) => decodeURIComponent(repo),
          path: (path: string) => decodeURIComponent(path),
        },
      },
    },
  },
  async getInitialURL() {
    // Check if app was opened from a deep link
    const url = await Linking.getInitialURL();

    if (url != null) {
      return url;
    }

    return undefined;
  },
  subscribe(listener) {
    const onReceiveURL = ({ url }: { url: string }) => {
      listener(url);
    };

    // Listen to incoming links from deep linking
    const subscription = Linking.addEventListener('url', onReceiveURL);

    return () => {
      subscription.remove();
    };
  },
};

/**
 * Parse GitHub URLs and extract repository info
 */
export const parseGitHubUrl = (url: string): {
  owner?: string;
  repo?: string;
  path?: string;
  topic?: string;
} | null => {
  try {
    const urlObj = new URL(url);

    // Handle github.com URLs
    if (urlObj.hostname === 'github.com') {
      const pathParts = urlObj.pathname.split('/').filter(Boolean);

      if (pathParts.length >= 2) {
        const [owner, repo, action, ...rest] = pathParts;

        // Repository URL: github.com/owner/repo
        if (!action || action === 'tree' || action === 'blob') {
          return {
            owner,
            repo: repo.replace(/\.git$/, ''),
            path: action ? rest.join('/') : undefined,
          };
        }

        // Topic URL: github.com/topics/topic-name
        if (owner === 'topics' && repo) {
          return {
            topic: repo,
          };
        }
      }
    }

    return null;
  } catch {
    return null;
  }
};
