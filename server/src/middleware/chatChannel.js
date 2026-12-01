export function setChatChannel(channel) {
  return (req, res, next) => {
    req.chatChannel = channel;
    next();
  };
}
