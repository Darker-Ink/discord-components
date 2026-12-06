/**
 * The media player animates with the client's older Animated library, whose springs take Origami tension and
 * friction. react-spring reads tension and friction as stiffness and damping, so convert them the way Animated
 * does (`fromOrigamiTensionAndFriction`).
 */
export const origamiSpring = ({ tension, friction }: { tension: number; friction: number }) => ({
  tension: (tension - 30) * 3.62 + 194,
  friction: (friction - 8) * 3 + 25,
});
