import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-04 - Messages persist after reload
// Technique: EP valid | Data: send 'persist <ts>' then reload
// Expected: Message still in the thread after refresh
try {
	String t = 'persist ' + System.currentTimeMillis()
	SB.openChat()
	SB.type(SB.COMPOSER, t)
	SB.click(SB.SEND)
	SB.expectLastMine(t)
	WebUI.refresh()
	SB.expectLastMine(t)
} finally {
	SB.close()
}
