import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

export type PostHogMaskViewProps = ViewProps & {
  children?: ReactNode;
};

export const PostHogMaskView = ({
  children,
  ...viewProps
}: PostHogMaskViewProps) => {
  return <View {...viewProps}>{children}</View>;
};
