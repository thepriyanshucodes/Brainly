export const getYouTubeId = (url: string): string => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : '';
};


export const getTweetId = (url: string): string => {
  const match = url.match(/status\/(\d+)/);
  return match ? match[1] : '';
};