/**
 * @name HawkTools
 * @author hawk
 * @description Spam, Autotyper, Autoreply pentru Revenge.
 * @version 1.0.0
 */

const { metro, patcher, fluxDispatcher } = revenge;
const { findByProps } = metro;

// Aici definim setarile care vor aparea ca butoane si casute in meniu
const settings = {
    spamEnabled: { value: false, type: "boolean", description: "Porneste Spam" },
    spamChannelId: { value: "", type: "string", description: "ID Canal Spam" },
    spamText: { value: "@everyone Hawk own u", type: "string", description: "Text Spam" },

    autoTypeEnabled: { value: false, type: "boolean", description: "Porneste Autotyper" },
    autoTypeChannelId: { value: "", type: "string", description: "ID Canal Autotyper" },
    autoTypeTargets: { value: "", type: "string", description: "ID Tinte (separate prin virgula)" },
    autoTypeTexts: { value: "Salut|Ce faci|Hawk own u", type: "string", description: "Texte (separate prin | )" },

    autoReplyEnabled: { value: false, type: "boolean", description: "Porneste Autoreply" },
    autoReplyTargets: { value: "", type: "string", description: "ID Tinte Reply (virgula)" },
    autoReplyTexts: { value: "Nu mai scrie|Esti prost|Hawk own u", type: "string", description: "Raspunsuri (separate prin | )" }
};

let spamInterval = null;
let autoTypeInterval = null;
let autoTypeIndex = 0;

module.exports = class HawkTools {
    start() {
        console.log("[HawkTools] Pornit.");
        
        const messageActions = findByProps("sendMessage");
        if (!messageActions) return;

        // 1. SPAM
        this.loop = setInterval(() => {
            if (settings.spamEnabled.value && settings.spamChannelId.value) {
                if (!spamInterval) {
                    spamInterval = setInterval(() => {
                        messageActions.sendMessage(settings.spamChannelId.value, { content: settings.spamText.value });
                    }, 150);
                }
            } else if (spamInterval) {
                clearInterval(spamInterval);
                spamInterval = null;
            }

            // 2. AUTOTYPER
            if (settings.autoTypeEnabled.value && settings.autoTypeChannelId.value) {
                if (!autoTypeInterval) {
                    const words = settings.autoTypeTexts.value.split("|").filter(t => t.trim());
                    autoTypeInterval = setInterval(() => {
                        if (words.length === 0) return;
                        if (autoTypeIndex >= words.length) autoTypeIndex = 0;
                        
                        let text = words[autoTypeIndex];
                        if (settings.autoTypeTargets.value) {
                            const pings = settings.autoTypeTargets.value.split(",").map(id => `<@${id.trim()}>`).join(" ");
                            text = `${pings} ${text}`;
                        }
                        messageActions.sendMessage(settings.autoTypeChannelId.value, { content: text });
                        autoTypeIndex++;
                    }, 2000);
                }
            } else if (autoTypeInterval) {
                clearInterval(autoTypeInterval);
                autoTypeInterval = null;
                autoTypeIndex = 0;
            }
        }, 1000);

        // 3. AUTOREPLY
        this.replyListener = (event) => {
            if (!settings.autoReplyEnabled.value) return;
            
            if (event.type === "MESSAGE_CREATE" && !event.message.author.bot) {
                const targets = settings.autoReplyTargets.value.split(",").map(id => id.trim());
                if (targets.includes(event.message.author.id)) {
                    const replies = settings.autoReplyTexts.value.split("|").filter(t => t.trim());
                    if (replies.length > 0) {
                        const randomReply = replies[Math.floor(Math.random() * replies.length)];
                        messageActions.sendMessage(event.message.channel_id, {
                            content: randomReply,
                            messageReference: { message_id: event.message.id, channel_id: event.message.channel_id, guild_id: event.message.guild_id }
                        });
                    }
                }
            }
        };
        fluxDispatcher.subscribe("MESSAGE_CREATE", this.replyListener);
    }

    stop() {
        if (this.loop) clearInterval(this.loop);
        if (spamInterval) clearInterval(spamInterval);
        if (autoTypeInterval) clearInterval(autoTypeInterval);
        if (this.replyListener) fluxDispatcher.unsubscribe("MESSAGE_CREATE", this.replyListener);
        console.log("[HawkTools] Oprit.");
    }

    getSettings() {
        return settings;
    }
};
