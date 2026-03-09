const generateBtn = document.getElementById('generateBtn');
const promptInput = document.getElementById('prompt');
const apiKeyInput = document.getElementById('apiKey');
const loadingSpinner = document.getElementById('loadingSpinner');
const imageContainer = document.getElementById('imageContainer');
const generatedImage = document.getElementById('generatedImage');
const downloadBtn = document.getElementById('downloadBtn');
const errorMessage = document.getElementById('errorMessage');
const charCount = document.getElementById('charCount');
const form = document.getElementById('generatorForm');

// Character counter
promptInput.addEventListener('input', (e) => {
    charCount.textContent = e.target.value.length;
});

// Form submission
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await generateImage();
});

async function generateImage() {
    const prompt = promptInput.value.trim();
    const apiKey = apiKeyInput.value.trim();

    if (!prompt) {
        showError('Please enter a text prompt');
        return;
    }

    // Hide previous results
    imageContainer.classList.add('hidden');
    errorMessage.classList.add('hidden');
    loadingSpinner.classList.remove('hidden');
    generateBtn.disabled = true;

    try {
        let imageBlob;

        if (apiKey) {
            // Use Hugging Face API with user's API key
            imageBlob = await generateWithHuggingFace(prompt, apiKey);
        } else {
            // Use public Stability AI API (requires registration but no payment for free tier)
            imageBlob = await generateWithStabilityAI(prompt);
        }

        displayImage(imageBlob);
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Failed to generate image. Please try again.');
    } finally {
        loadingSpinner.classList.add('hidden');
        generateBtn.disabled = false;
    }
}

async function generateWithHuggingFace(prompt, apiKey) {
    const modelId = 'stabilityai/stable-diffusion-2-1';
    const response = await fetch(
        `https://api-inference.huggingface.co/models/${modelId}`,
        {
            headers: { Authorization: `Bearer ${apiKey}` },
            method: 'POST',
            body: JSON.stringify({ inputs: prompt }),
        }
    );

    if (!response.ok) {
        const error = await response.json();
        if (error.error && error.error.includes('authorization')) {
            throw new Error('Invalid API key. Please check your Hugging Face API key.');
        }
        throw new Error(error.error || 'Failed to generate image');
    }

    return await response.blob();
}

async function generateWithStabilityAI(prompt) {
    // Using a free public API for demonstration
    // In production, you'd want to use a proper service with your own API key
    try {
        // Using Replicate API (requires API key, but free tier available)
        const response = await fetch('https://api.replicate.com/v1/predictions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Token r8_' // This is a placeholder - users should register
            },
            body: JSON.stringify({
                version: 'db21e45d3f7023abc2e30ba0bf51b1c652510a14e2479898898e55bc8f98e7e3',
                input: {
                    prompt: prompt,
                    num_outputs: 1,
                    guidance_scale: 7.5,
                    num_inference_steps: 50
                }
            })
        });

        if (!response.ok) {
            throw new Error('Replicate API is not available. Please use Hugging Face API key instead.');
        }

        const result = await response.json();
        
        // Fetch the generated image
        if (result.output && result.output.length > 0) {
            const imageResponse = await fetch(result.output[0]);
            return await imageResponse.blob();
        } else {
            throw new Error('No image was generated. Please try again.');
        }
    } catch (error) {
        // Fallback: Show instructions for using Hugging Face API
        throw new Error(
            'To generate images without an API key, please add your Hugging Face API key. ' +
            'Get a free one at https://huggingface.co/settings/tokens'
        );
    }
}

function displayImage(imageBlob) {
    const imageUrl = URL.createObjectURL(imageBlob);
    generatedImage.src = imageUrl;
    imageContainer.classList.remove('hidden');
    
    // Store the blob for download
    downloadBtn.onclick = () => downloadImage(imageUrl);
}

function downloadImage(imageUrl) {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `generated-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

// Save API key to localStorage (optional)
apiKeyInput.addEventListener('change', () => {
    if (apiKeyInput.value) {
        localStorage.setItem('huggingFaceApiKey', apiKeyInput.value);
    }
});

// Load API key from localStorage on page load
window.addEventListener('load', () => {
    const savedApiKey = localStorage.getItem('huggingFaceApiKey');
    if (savedApiKey) {
        apiKeyInput.value = savedApiKey;
    }
});
