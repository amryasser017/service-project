import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-05 - Conversation list shows the last message preview
// Technique: EP valid | Data: send 'preview <ts>'
// Expected: List item shows 'You: preview <ts>'
try {
	String t = 'preview ' + System.currentTimeMillis()
	SB.openChat()
	SB.type(SB.COMPOSER, t)
	SB.click(SB.SEND)
	SB.expectText('a[href*="/messages?c="]', 'You: ' + t)
} finally {
	SB.close()
}
