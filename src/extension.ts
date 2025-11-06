import * as vscode from 'vscode';
import * as path from 'path';

export function activate(context: vscode.ExtensionContext) {
    console.log('Circular Clock extension is now active!');

    // Track current webview panel
    let currentPanel: vscode.WebviewPanel | undefined = undefined;

    // Command to show circular clock in a webview
    let showCircularClockCommand = vscode.commands.registerCommand('vscode-circular-clock.showCircularClock', () => {
        if (currentPanel) {
            currentPanel.reveal(vscode.ViewColumn.One);
        } else {
            currentPanel = vscode.window.createWebviewPanel(
                'circularClock',
                'Circular Clock',
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    localResourceRoots: [
                        vscode.Uri.file(path.join(context.extensionPath, 'media'))
                    ]
                }
            );

            currentPanel.webview.html = getWebviewContent();

            // Update clock every second
            const updateClock = () => {
                if (currentPanel) {
                    currentPanel.webview.postMessage({ 
                        type: 'updateTime',
                        time: new Date().toLocaleTimeString()
                    });
                }
            };

            const interval = setInterval(updateClock, 1000);

            // Clean up when panel is closed
            currentPanel.onDidDispose(() => {
                clearInterval(interval);
                currentPanel = undefined;
            }, null, context.subscriptions);
        }
    });

    // Command to insert ASCII circular clock at cursor position
    let insertClockCommand = vscode.commands.registerCommand('vscode-circular-clock.insertClock', () => {
        const editor = vscode.window.activeTextEditor;
        
        if (editor) {
            const position = editor.selection.active;
            const clock = generateAsciiClock();
            
            editor.edit(editBuilder => {
                editBuilder.insert(position, clock);
            });
        }
    });

    context.subscriptions.push(showCircularClockCommand, insertClockCommand);
}

export function deactivate() {}

function getWebviewContent(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Circular Clock</title>
    <style>
        body {
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            font-family: var(--vscode-font-family);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            padding: 20px;
        }

        .clock-container {
            text-align: center;
        }

        .clock-circle {
            width: 300px;
            height: 300px;
            border: 8px solid var(--vscode-button-background);
            border-radius: 50%;
            position: relative;
            background: var(--vscode-editor-inactiveSelectionBackground);
            box-shadow: 0 0 20px rgba(0,0,0,0.3);
        }

        .clock-center {
            width: 12px;
            height: 12px;
            background: var(--vscode-button-background);
            border-radius: 50%;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            z-index: 10;
        }

        .hour-hand, .minute-hand, .second-hand {
            position: absolute;
            bottom: 50%;
            left: 50%;
            transform-origin: bottom center;
            border-radius: 4px;
        }

        .hour-hand {
            width: 6px;
            height: 70px;
            background: var(--vscode-editor-foreground);
            transform: translateX(-50%) rotate(0deg);
        }

        .minute-hand {
            width: 4px;
            height: 100px;
            background: var(--vscode-button-background);
            transform: translateX(-50%) rotate(0deg);
        }

        .second-hand {
            width: 2px;
            height: 110px;
            background: var(--vscode-charts-red);
            transform: translateX(-50%) rotate(0deg);
        }

        .number {
            position: absolute;
            font-size: 18px;
            font-weight: bold;
            color: var(--vscode-editor-foreground);
        }

        .digital-time {
            margin-top: 30px;
            font-size: 24px;
            font-weight: bold;
            color: var(--vscode-button-background);
            background: var(--vscode-editor-lineHighlightBackground);
            padding: 10px 20px;
            border-radius: 10px;
            border: 2px solid var(--vscode-button-border);
        }

        .clock-title {
            font-size: 18px;
            margin-bottom: 20px;
            color: var(--vscode-descriptionForeground);
        }
    </style>
</head>
<body>
    <div class="clock-container">
        <div class="clock-title">Circular Clock</div>
        <div class="clock-circle" id="clockCircle">
            <!-- Numbers will be added by JavaScript -->
            <div class="hour-hand" id="hourHand"></div>
            <div class="minute-hand" id="minuteHand"></div>
            <div class="second-hand" id="secondHand"></div>
            <div class="clock-center"></div>
        </div>
        <div class="digital-time" id="digitalTime">00:00:00</div>
    </div>

    <script>
        const clockCircle = document.getElementById('clockCircle');
        const hourHand = document.getElementById('hourHand');
        const minuteHand = document.getElementById('minuteHand');
        const secondHand = document.getElementById('secondHand');
        const digitalTime = document.getElementById('digitalTime');

        // Add numbers to the clock
        for (let i = 1; i <= 12; i++) {
            const number = document.createElement('div');
            number.className = 'number';
            number.textContent = i;
            
            const angle = (i - 3) * 30 * (Math.PI / 180);
            const radius = 120;
            const x = 150 + radius * Math.cos(angle);
            const y = 150 + radius * Math.sin(angle);
            
            number.style.left = x + 'px';
            number.style.top = y + 'px';
            number.style.transform = 'translate(-50%, -50%)';
            
            clockCircle.appendChild(number);
        }

        function updateClock() {
            const now = new Date();
            const hours = now.getHours() % 12;
            const minutes = now.getMinutes();
            const seconds = now.getSeconds();
            const milliseconds = now.getMilliseconds();

            // Calculate angles
            const secondAngle = (seconds + milliseconds / 1000) * 6; // 360/60 = 6 degrees per second
            const minuteAngle = (minutes + seconds / 60) * 6; // 360/60 = 6 degrees per minute
            const hourAngle = (hours + minutes / 60) * 30; // 360/12 = 30 degrees per hour

            // Apply rotations
            secondHand.style.transform = \`translateX(-50%) rotate(\${secondAngle}deg)\`;
            minuteHand.style.transform = \`translateX(-50%) rotate(\${minuteAngle}deg)\`;
            hourHand.style.transform = \`translateX(-50%) rotate(\${hourAngle}deg)\`;

            // Update digital time
            digitalTime.textContent = now.toLocaleTimeString();
        }

        // Update clock immediately and then every 50ms for smooth animation
        updateClock();
        setInterval(updateClock, 50);

        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'updateTime') {
                digitalTime.textContent = message.time;
            }
        });
    </script>
</body>
</html>`;
}

function generateAsciiClock(): string {
    const now = new Date();
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    
    // Simple ASCII clock representation
    return `
// Circular Clock - ${now.toLocaleTimeString()}
// 
//      ╭───◯───╮
//     │   ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}   │
//     │   ${seconds.toString().padStart(2, '0')}     │
//      ╰────────╯
// 
`;
}