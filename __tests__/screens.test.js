import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";
import AppTextField from "../components/AppTextField";
import AwardsCard from "../components/AwardsCard";
import ErrorBoundary from "../components/ErrorBoundary";
import PersonRow from "../components/PersonRow";
import RecordRow from "../components/RecordRow";
import { getRecordIllustrationKey } from "../constants/illustrations";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import LoginScreen from "../screens/LoginScreen";
import { Text } from "react-native";

// What the person sees on the main pieces of the app. Animations need native
// code: a plain pressable and no-op bursts stand in for them.
jest.mock("../components/PressableScale", () => {
  const { Pressable } = require("react-native");
  return Pressable;
});
jest.mock("../components/BurstProvider", () => ({
  useBurst: () => () => {},
}));
// Icon fonts are not in the test bundle.
jest.mock("expo-font", () => ({
  ...jest.requireActual("expo-font"),
  isLoaded: () => true,
  loadAsync: async () => {},
}));

const mockLogin = jest.fn();
jest.mock("../context/UserContext", () => ({
  useUser: () => ({ login: mockLogin }),
}));
jest.mock("../utils/biometricService", () => ({
  isBiometricSupported: jest.fn().mockResolvedValue(false),
  getSavedEmail: jest.fn().mockResolvedValue(null),
  readCredentials: jest.fn(),
  saveCredentials: jest.fn(),
  clearCredentials: jest.fn(),
}));

const show = (element) => render(<PaperProvider>{element}</PaperProvider>);

const record = {
  id: "1",
  pain: "Cabeza",
  painTypeId: "7",
  painLevel: 6,
  notes: "tras el trabajo",
};

const row = (extra = {}, props = {}) =>
  show(
    <RecordRow
      record={{ ...record, ...extra }}
      illustrationKey={getRecordIllustrationKey(record)}
      subtitle="08:05 am"
      onEdit={jest.fn()}
      onDelete={jest.fn()}
      {...props}
    />,
  );

describe("record row", () => {
  it("shows the pain, the time, the intensity and the notes", async () => {
    await row();
    expect(screen.getByText("Cabeza")).toBeTruthy();
    expect(screen.getByText("08:05 am")).toBeTruthy();
    expect(screen.getByLabelText("Intensidad 6 de 10")).toBeTruthy();
    expect(screen.getByText("tras el trabajo")).toBeTruthy();
    expect(screen.queryByText("Pendiente de enviar")).toBeNull();
  });

  it("offers edit and delete in its menu", async () => {
    await row();
    await fireEvent.press(screen.getByLabelText("Más acciones de Cabeza"));
    expect(screen.getByLabelText("Editar")).toBeTruthy();
    expect(screen.getByLabelText("Eliminar")).toBeTruthy();
  });

  it("marks a record not sent yet and does not let it be edited", async () => {
    await row({ pending: true });
    expect(screen.getByText("Pendiente de enviar")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Más acciones de Cabeza"));
    expect(screen.queryByLabelText("Editar")).toBeNull();
    expect(screen.getByLabelText("Eliminar")).toBeTruthy();
  });
});

describe("person card", () => {
  it("opens the person and shows the medal of its place", async () => {
    const onPress = jest.fn();
    await show(
      <PersonRow
        person={{ id: "1", name: "Ana" }}
        detail="Hermana · 3 registros"
        place={1}
        onPress={onPress}
        accessibilityLabel="Registrar dolor de Ana"
      />,
    );
    expect(screen.getByText("Hermana · 3 registros")).toBeTruthy();
    expect(screen.getByLabelText("Primer lugar")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Registrar dolor de Ana"));
    expect(onPress).toHaveBeenCalled();
  });
});

describe("password field", () => {
  it("hides what is typed until the eye is pressed", async () => {
    await show(<AppTextField label="Contraseña" value="secreta" secureTextEntry />);
    expect(screen.getByDisplayValue("secreta").props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText("Mostrar contraseña"));
    expect(screen.getByDisplayValue("secreta").props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText("Ocultar contraseña")).toBeTruthy();
  });
});

describe("sign in", () => {
  it("asks for the email and the password before calling the API", async () => {
    await show(<LoginScreen navigation={{ navigate: jest.fn() }} />);
    await fireEvent.press(screen.getAllByText("Iniciar Sesión").at(-1));
    expect(await screen.findByText("Escribe tu correo.")).toBeTruthy();
    expect(screen.getByText("Escribe tu contraseña.")).toBeTruthy();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("goes to the password help", async () => {
    const navigate = jest.fn();
    await show(<LoginScreen navigation={{ navigate }} />);
    await fireEvent.press(screen.getByText("Olvidé mi contraseña"));
    expect(navigate).toHaveBeenCalledWith("ForgotPassword");
  });
});

describe("password help", () => {
  it("says it cannot send mail yet and goes back", async () => {
    const goBack = jest.fn();
    await show(<ForgotPasswordScreen navigation={{ goBack }} />);
    expect(screen.getByText("Aún no podemos enviarte un correo")).toBeTruthy();
    await fireEvent.press(screen.getByText("Volver al inicio de sesión"));
    expect(goBack).toHaveBeenCalled();
  });
});

describe("awards card", () => {
  it("lists each prize with its winner", async () => {
    await show(
      <AwardsCard
        rangeLabel="09 – 15 nov 2026"
        awards={[
          { id: "golden", emoji: "🏆", title: "Quejido de oro", winner: "Ana", reason: "Mucho." },
        ]}
      />,
    );
    expect(screen.getByText("Premios del Ay")).toBeTruthy();
    expect(screen.getByText("09 – 15 nov 2026")).toBeTruthy();
    expect(screen.getByText("Quejido de oro")).toBeTruthy();
    expect(screen.getByText("Ana")).toBeTruthy();
  });
});

describe("when a screen fails", () => {
  it("shows the error screen and can try again", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    let broken = true;
    const Fragile = () => {
      if (broken) throw new Error("boom");
      return <Text>Todo bien</Text>;
    };
    await render(
      <ErrorBoundary>
        <Fragile />
      </ErrorBoundary>,
    );
    expect(screen.getByText("A la app le dio un achaque")).toBeTruthy();
    broken = false;
    await fireEvent.press(screen.getByText("Intentar de nuevo"));
    expect(screen.getByText("Todo bien")).toBeTruthy();
    console.error.mockRestore();
  });
});
