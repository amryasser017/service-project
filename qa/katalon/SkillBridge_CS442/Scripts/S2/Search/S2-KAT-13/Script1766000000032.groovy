import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-13 - Very long query (61 characters)
// Technique: BVA max+1 (61 chars) | Data: 'q' x 61
// Expected: Empty state; no error
try {
	SB.open('/skills')
	SB.type(SB.SEARCH, 'q' * 61)
	SB.expectVisible(SB.EMPTY)
} finally {
	SB.close()
}
