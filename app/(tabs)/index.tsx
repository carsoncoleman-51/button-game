import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View
} from 'react-native';

//
// ------------------------------------------------------------
// TYPES
// ------------------------------------------------------------
//

type ColorName =
  | 'red'
  | 'blue'
  | 'yellow'
  | 'green'
  | 'pink'
  | 'orange'
  | 'purple'
  | 'white'
  | 'black'
  | 'gold';

//
// ------------------------------------------------------------
// STORAGE KEYS
// ------------------------------------------------------------
//

const HIGH_SCORE_KEY = 'THE_BUTTON_GAME_HIGH_SCORE';
const AUDIO_ENABLED_KEY = 'AUDIO_ENABLED_TBG';
const BUTTON_COLOR_KEY = 'BUTTON_COLOR_TBG';

//
// ------------------------------------------------------------
// COLOR REQUIREMENTS & VALUES
// ------------------------------------------------------------
//

const COLOR_REQUIREMENTS: Record<ColorName, number> = {
  red: 0,
  blue: 5,
  yellow: 6,
  green: 7,
  pink: 8,
  orange: 9,
  purple: 10,
  white: 12,
  black: 15,
  gold: 20
};

const COLOR_VALUES: Record<ColorName, string> = {
  red: "#ff4040",
  blue: "#3b82f6",
  yellow: "#facc15",
  green: "#22c55e",
  pink: "#ec4899",
  orange: "#fb923c",
  purple: "#a855f7",
  white: "#ffffff",
  black: "#000000",
  gold: "#fbbf24"
};

//
// ------------------------------------------------------------
// MAIN COMPONENT
// ------------------------------------------------------------
//

export default function HomeScreen() {
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('Tap the circle!');
  const [highScore, setHighScore] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [buttonColor, setButtonColor] = useState<ColorName>('red');

  const [showHighScoreModal, setShowHighScoreModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);

  const highScoreScale = useRef(new Animated.Value(0)).current;

  //
  // Enable audio in silent mode (iPhone)
  //
  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
  }, []);

  //
  // Load saved data at startup
  //
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedHS = await AsyncStorage.getItem(HIGH_SCORE_KEY);
        if (savedHS !== null) setHighScore(parseInt(savedHS, 10));

        const savedAudio = await AsyncStorage.getItem(AUDIO_ENABLED_KEY);
        if (savedAudio !== null) setAudioEnabled(savedAudio === 'true');

        const savedColor = await AsyncStorage.getItem(BUTTON_COLOR_KEY);
        if (savedColor !== null) setButtonColor(savedColor as ColorName);
      } catch {}
    };
    loadData();
  }, []);

  //
  // Play a sound on new high score (if audio enabled)
  //
  async function playSound() {
    if (!audioEnabled) return;

    try {
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/win_audio.mp3')
      );
      await sound.playAsync();
    } catch (e) {
      console.log("Audio error:", e);
    }
  }

  //
  // Animate high score modal
  //
  const triggerHighScoreAnimation = () => {
    highScoreScale.setValue(0);
    Animated.spring(highScoreScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true
    }).start();
  };

  //
  // Main button logic (50/50 chance)
  //
  const handlePress = async () => {
    const isCorrect = Math.random() < 0.5;

    if (isCorrect) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      setMessage('✔️ Correct!');
    } else {
      if (streak > highScore) {
        await AsyncStorage.setItem(HIGH_SCORE_KEY, String(streak));

        setHighScore(streak);
        triggerHighScoreAnimation();
        playSound();

        Vibration.vibrate(150);


        setShowHighScoreModal(true);
      }

      setStreak(0);
      setMessage('❌ Wrong! Streak reset.');
      
    }
  };

  //
  // Reset after closing high score modal
  //
  const handlePlayAgain = () => {
    setShowHighScoreModal(false);
    setStreak(0);
    setMessage('Tap the circle!');
  };

  //
  // Toggle audio on/off
  //
  const toggleAudio = async () => {
    const newVal = !audioEnabled;
    setAudioEnabled(newVal);
    await AsyncStorage.setItem(AUDIO_ENABLED_KEY, String(newVal));
  };

  //
  // Reset high score
  //
  const resetScore = async () => {
    await AsyncStorage.setItem(HIGH_SCORE_KEY, "0");
    setHighScore(0);
    setStreak(0);
    setMessage("High score reset!");
  };

  //
  // Color picker (locked/unlocked logic)
  //
  const selectColor = async (colorName: ColorName) => {
    if (highScore < COLOR_REQUIREMENTS[colorName]) return;

    setButtonColor(colorName);
    await AsyncStorage.setItem(BUTTON_COLOR_KEY, colorName);

    setShowColorModal(false);
  };

  //
  // ------------------------------------------------------------
  // UI RENDER
  // ------------------------------------------------------------
  //
  return (
    <View style={styles.container}>
      <Text style={styles.gameTitle}>THE BUTTON GAME</Text>
      <Text style={styles.highScore}>High Score: {highScore}</Text>
      <Text style={styles.streak}>Streak: {streak}</Text>

      <TouchableOpacity
        style={[styles.circle, { backgroundColor: COLOR_VALUES[buttonColor] }]}
        onPress={handlePress}
      >
        <Text style={styles.circleText}>Tap</Text>
      </TouchableOpacity>

      <Text style={styles.msg}>{message}</Text>

      {/* SETTINGS BUTTONS */}
      <View style={{ marginTop: 30 }}>
        <TouchableOpacity style={styles.settingsButton} onPress={toggleAudio}>
          <Text style={styles.settingsButtonText}>
            Audio: {audioEnabled ? "ON" : "OFF"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.settingsButton, { backgroundColor: "#ff4040", marginTop: 10 }]}
          onPress={resetScore}
        >
          <Text style={styles.settingsButtonText}>Reset High Score</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.settingsButton, { backgroundColor: "#3b82f6", marginTop: 10 }]}
          onPress={() => setShowColorModal(true)}
        >
          <Text style={styles.settingsButtonText}>Customize Colors</Text>
        </TouchableOpacity>
      </View>

      {/* COLOR PICKER MODAL */}
      <Modal
        visible={showColorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowColorModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.colorModal}>
            <Text style={styles.modalTitle}>Select Button Color</Text>

            {(Object.keys(COLOR_VALUES) as ColorName[]).map((colorName) => {
              const unlocked = highScore >= COLOR_REQUIREMENTS[colorName];

              return (
                <TouchableOpacity
                  key={colorName}
                  onPress={() => unlocked && selectColor(colorName)}
                  style={[
                    styles.colorOption,
                    {
                      backgroundColor: unlocked ? COLOR_VALUES[colorName] : "#555",
                      opacity: unlocked ? 1 : 0.4
                    }
                  ]}
                >
                  <Text style={styles.colorOptionText}>
                    {colorName.toUpperCase()}{" "}
                    {!unlocked && `(Req: ${COLOR_REQUIREMENTS[colorName]})`}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[styles.modalButton, { marginTop: 20 }]}
              onPress={() => setShowColorModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* NEW HIGH SCORE MODAL */}
      <Modal visible={showHighScoreModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [
                  {
                    scale: highScoreScale.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.7, 1]
                    })
                  }
                ]
              }
            ]}
          >
            <Text style={styles.modalTitle}>🔥 NEW HIGH SCORE!</Text>
            <Text style={styles.modalScore}>Streak: {highScore}</Text>

            <View style={styles.modalButtons}>
              <Pressable style={styles.modalButton} onPress={handlePlayAgain}>
                <Text style={styles.modalButtonText}>Try Again</Text>
              </Pressable>

              <Pressable
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowHighScoreModal(false)}
              >
                <Text style={styles.modalButtonText}>Close</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

//
// ------------------------------------------------------------
// STYLES
// ------------------------------------------------------------
//

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#202020',
    alignItems: 'center',
    justifyContent: 'center'
  },

  gameTitle: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#ffdd55',
    marginBottom: 10
  },

  highScore: {
    fontSize: 20,
    color: '#ff9f43',
    marginBottom: 5
  },

  streak: {
    fontSize: 24,
    color: '#00eaff',
    marginBottom: 40
  },

  circle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center'
  },

  circleText: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold'
  },

  msg: {
    marginTop: 30,
    color: '#f0f0f0',
    fontSize: 20
  },

  settingsButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: "#444",
    borderRadius: 10
  },

  settingsButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center"
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  modalContent: {
    width: '80%',
    backgroundColor: '#2b2b2b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center'
  },

  colorModal: {
    width: "85%",
    backgroundColor: "#2b2b2b",
    padding: 20,
    borderRadius: 16
  },

  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffdd55',
    marginBottom: 20
  },

  modalScore: {
    fontSize: 20,
    color: '#00eaff',
    marginBottom: 20
  },

  modalButtons: {
    flexDirection: 'row',
    gap: 10
  },

  modalButton: {
    backgroundColor: "#ff4040",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10
  },

  modalButtonSecondary: {
    backgroundColor: '#555'
  },

  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600'
  },

  colorOption: {
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 10
  },

  colorOptionText: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    color: "black"
  }
});
