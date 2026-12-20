import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-03 - HTML in a message is shown as text
// Technique: EP invalid (XSS) | Data: '<b>bold</b><img src=x onerror=alert(1)>'
// Expected: Bubble shows the literal text; no element rendered, no alert
try {
	SB.openChat()
	SB.fill(SB.COMPOSER, '<b>bold</b><img src=x onerror=alert(1)>')
	SB.click(SB.SEND)
	SB.expectLastMine('<b>bold</b>')
} finally {
	SB.close()
}
