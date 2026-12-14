import React, { useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SelectOption<T extends string | number = string> {
  label: string;
  value: T;
  subtitle?: string;
}

interface SelectModalProps<T extends string | number = string> {
  label?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  title?: string;
  renderTrigger?: (open: () => void, selectedLabel: string) => React.ReactNode;
}

export default function SelectModal<T extends string | number = string>({
  label,
  value,
  options,
  onChange,
  title = 'Select Option',
  renderTrigger,
}: SelectModalProps<T>) {
  const [visible, setVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value) || options[0];
  const selectedLabel = selected ? selected.label : String(value);

  return (
    <>
      {renderTrigger ? (
        renderTrigger(() => setVisible(true), selectedLabel)
      ) : (
        <Pressable
          onPress={() => setVisible(true)}
          className="flex-row items-center justify-between bg-white border border-line rounded-xl px-3.5 py-2.5 active:bg-subtle"
        >
          <View className="flex-1 pr-2">
            {label ? (
              <Text className="text-[11px] font-bold text-faint uppercase">
                {label}
              </Text>
            ) : null}
            <Text
              numberOfLines={1}
              className="text-ink font-bold text-[13.5px] mt-0.5"
            >
              {selectedLabel}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={16} color="#475569" />
        </Pressable>
      )}

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <Pressable
            className="flex-1"
            onPress={() => setVisible(false)}
          />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="bg-white rounded-t-3xl max-h-[75%] border-t border-lineSoft"
          >
            <View className="flex-row items-center justify-between px-5 py-4 border-b border-lineSoft">
              <Text className="text-ink font-extrabold text-base">{title}</Text>
              <Pressable
                onPress={() => setVisible(false)}
                className="w-8 h-8 rounded-full bg-subtle items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#0f172a" />
              </Pressable>
            </View>

            <FlatList
              data={options}
              keyExtractor={(item) => String(item.value)}
              contentContainerStyle={{ padding: 12 }}
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setVisible(false);
                    }}
                    className={`flex-row items-center justify-between px-4 py-3 rounded-xl mb-1.5 ${
                      active ? 'bg-primary/10 border border-primary/30' : 'bg-white'
                    }`}
                  >
                    <View className="flex-1 pr-3">
                      <Text
                        className={`text-sm font-bold ${
                          active ? 'text-primary' : 'text-ink'
                        }`}
                      >
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text className="text-xs text-muted mt-0.5">
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {active ? (
                      <Ionicons name="checkmark-circle" size={20} color="#c73e2c" />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
